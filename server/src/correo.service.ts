import { Injectable, Logger } from '@nestjs/common';
import * as fs from 'fs';
import * as nodemailer from 'nodemailer';
import * as path from 'path';
import * as QRCode from 'qrcode';
import { CONFIG } from './config';

export interface Adjunto {
  nombre: string;
  tipo: string;
  contenido: Buffer;
  /** Si tiene cid, la imagen también se muestra dentro del correo (<img src="cid:...">) */
  cid?: string;
}

export interface Correo {
  para: string[];
  asunto: string;
  html: string;
  adjuntos?: Adjunto[];
}

@Injectable()
export class CorreoService {
  private readonly log = new Logger('Correo');
  private transporte?: nodemailer.Transporter;

  /** Envía sin interrumpir el flujo: si falla, lo registra en la consola y devuelve false. */
  async enviar(c: Correo): Promise<boolean> {
    if (!c.para.length) return false;
    try {
      if (CONFIG.correo.driver === 'smtp') await this.porSmtp(c);
      else if (CONFIG.correo.driver === 'apps-script') await this.porAppsScript(c);
      else await this.aArchivo(c);
      return true;
    } catch (e) {
      this.log.error(`No se pudo enviar «${c.asunto}» a ${c.para.join(', ')}: ${(e as Error).message}`);
      return false;
    }
  }

  /** QR (PNG) con el enlace al formulario de asistencia. */
  async qrAsistencia(codigo: string, titulo: string): Promise<{ png: Buffer; url: string }> {
    const { url, entradaEvento } = CONFIG.formulario;
    let destino: string;
    if (url && entradaEvento) {
      const sep = url.includes('?') ? '&' : '?';
      destino = `${url}${sep}usp=pp_url&${entradaEvento}=${encodeURIComponent(`${codigo} · ${titulo}`)}`;
    } else {
      this.log.warn('FORM_URL / FORM_ENTRY_EVENTO no están configurados: el QR solo contendrá el código de la reserva.');
      destino = `Asistencia ${codigo} · ${titulo}`;
    }
    const png = await QRCode.toBuffer(destino, { width: 600, margin: 2, color: { dark: '#1B4A6B', light: '#FFFFFF' } });
    return { png, url: destino };
  }

  // ----- Modo consola: guarda el correo como .html para verlo en el navegador -----
  private async aArchivo(c: Correo) {
    const carpeta = path.join(process.cwd(), 'correos-generados');
    fs.mkdirSync(carpeta, { recursive: true });
    let html = c.html;
    for (const a of c.adjuntos || []) {
      if (a.cid) html = html.split(`cid:${a.cid}`).join(`data:${a.tipo};base64,${a.contenido.toString('base64')}`);
    }
    const sello = new Date().toISOString().replace(/[:.]/g, '-');
    const nombre = `${sello}_${c.asunto.replace(/[^a-zA-Z0-9áéíóúñÁÉÍÓÚÑ -]/g, '').slice(0, 60).trim().replace(/\s+/g, '_')}.html`;
    const cabecera = `<!-- Para: ${c.para.join(', ')} | Asunto: ${c.asunto} -->\n`;
    fs.writeFileSync(path.join(carpeta, nombre), cabecera + html, 'utf8');
    this.log.log(`[consola] «${c.asunto}» → ${c.para.join(', ')}  (server/correos-generados/${nombre})`);
  }

  // ----- SMTP (por ejemplo Gmail con contraseña de aplicación) -----
  private async porSmtp(c: Correo) {
    const s = CONFIG.correo.smtp;
    if (!s.user || !s.pass) throw new Error('Faltan SMTP_USER / SMTP_PASS en server/.env');
    this.transporte ??= nodemailer.createTransport({
      host: s.host,
      port: s.port,
      secure: s.port === 465,
      auth: { user: s.user, pass: s.pass },
    });
    await this.transporte.sendMail({
      from: `"${CONFIG.correo.remitente}" <${s.user}>`,
      to: c.para.join(', '),
      subject: c.asunto,
      html: c.html,
      attachments: (c.adjuntos || []).map((a) => ({ filename: a.nombre, content: a.contenido, contentType: a.tipo, cid: a.cid })),
    });
    this.log.log(`[smtp] «${c.asunto}» → ${c.para.join(', ')}`);
  }

  // ----- Google Apps Script (envía desde la cuenta de Google que publicó el script) -----
  private async porAppsScript(c: Correo) {
    const { appsScriptUrl, appsScriptSecreto, remitente } = CONFIG.correo;
    if (!appsScriptUrl) throw new Error('Falta APPS_SCRIPT_URL en server/.env');
    const res = await fetch(appsScriptUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        secreto: appsScriptSecreto,
        para: c.para.join(','),
        asunto: c.asunto,
        html: c.html,
        remitente,
        adjuntos: (c.adjuntos || []).map((a) => ({ nombre: a.nombre, tipo: a.tipo, cid: a.cid, base64: a.contenido.toString('base64') })),
      }),
      redirect: 'follow',
    });
    const texto = await res.text();
    let ok = false;
    try {
      ok = JSON.parse(texto).ok === true;
    } catch {
      /* respuesta no JSON: Google pidió iniciar sesión o la URL es incorrecta */
    }
    if (!ok) throw new Error(`Apps Script respondió ${res.status}: ${texto.slice(0, 200)}`);
    this.log.log(`[apps-script] «${c.asunto}» → ${c.para.join(', ')}`);
  }
}
