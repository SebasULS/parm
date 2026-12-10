"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __importStar = (this && this.__importStar) || function (mod) {
    if (mod && mod.__esModule) return mod;
    var result = {};
    if (mod != null) for (var k in mod) if (k !== "default" && Object.prototype.hasOwnProperty.call(mod, k)) __createBinding(result, mod, k);
    __setModuleDefault(result, mod);
    return result;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.CorreoService = void 0;
const common_1 = require("@nestjs/common");
const fs = __importStar(require("fs"));
const nodemailer = __importStar(require("nodemailer"));
const path = __importStar(require("path"));
const QRCode = __importStar(require("qrcode"));
const config_1 = require("./config");
let CorreoService = class CorreoService {
    constructor() {
        this.log = new common_1.Logger('Correo');
    }
    /** Envía sin interrumpir el flujo: si falla, lo registra en la consola y devuelve false. */
    async enviar(c) {
        if (!c.para.length)
            return false;
        try {
            if (config_1.CONFIG.correo.driver === 'smtp')
                await this.porSmtp(c);
            else if (config_1.CONFIG.correo.driver === 'apps-script')
                await this.porAppsScript(c);
            else
                await this.aArchivo(c);
            return true;
        }
        catch (e) {
            this.log.error(`No se pudo enviar «${c.asunto}» a ${c.para.join(', ')}: ${e.message}`);
            return false;
        }
    }
    /** QR (PNG) con el enlace al formulario de asistencia. */
    async qrAsistencia(codigo, titulo) {
        const { url, entradaEvento } = config_1.CONFIG.formulario;
        let destino;
        if (url && entradaEvento) {
            const sep = url.includes('?') ? '&' : '?';
            destino = `${url}${sep}usp=pp_url&${entradaEvento}=${encodeURIComponent(`${codigo} · ${titulo}`)}`;
        }
        else {
            this.log.warn('FORM_URL / FORM_ENTRY_EVENTO no están configurados: el QR solo contendrá el código de la reserva.');
            destino = `Asistencia ${codigo} · ${titulo}`;
        }
        const png = await QRCode.toBuffer(destino, { width: 600, margin: 2, color: { dark: '#1B4A6B', light: '#FFFFFF' } });
        return { png, url: destino };
    }
    // ----- Modo consola: guarda el correo como .html para verlo en el navegador -----
    async aArchivo(c) {
        const carpeta = path.join(process.cwd(), 'correos-generados');
        fs.mkdirSync(carpeta, { recursive: true });
        let html = c.html;
        for (const a of c.adjuntos || []) {
            if (a.cid)
                html = html.split(`cid:${a.cid}`).join(`data:${a.tipo};base64,${a.contenido.toString('base64')}`);
        }
        const sello = new Date().toISOString().replace(/[:.]/g, '-');
        const nombre = `${sello}_${c.asunto.replace(/[^a-zA-Z0-9áéíóúñÁÉÍÓÚÑ -]/g, '').slice(0, 60).trim().replace(/\s+/g, '_')}.html`;
        const cabecera = `<!-- Para: ${c.para.join(', ')} | Asunto: ${c.asunto} -->\n`;
        fs.writeFileSync(path.join(carpeta, nombre), cabecera + html, 'utf8');
        this.log.log(`[consola] «${c.asunto}» → ${c.para.join(', ')}  (server/correos-generados/${nombre})`);
    }
    // ----- SMTP (por ejemplo Gmail con contraseña de aplicación) -----
    async porSmtp(c) {
        const s = config_1.CONFIG.correo.smtp;
        if (!s.user || !s.pass)
            throw new Error('Faltan SMTP_USER / SMTP_PASS en server/.env');
        this.transporte ??= nodemailer.createTransport({
            host: s.host,
            port: s.port,
            secure: s.port === 465,
            auth: { user: s.user, pass: s.pass },
        });
        await this.transporte.sendMail({
            from: `"${config_1.CONFIG.correo.remitente}" <${s.user}>`,
            to: c.para.join(', '),
            subject: c.asunto,
            html: c.html,
            attachments: (c.adjuntos || []).map((a) => ({ filename: a.nombre, content: a.contenido, contentType: a.tipo, cid: a.cid })),
        });
        this.log.log(`[smtp] «${c.asunto}» → ${c.para.join(', ')}`);
    }
    // ----- Google Apps Script (envía desde la cuenta de Google que publicó el script) -----
    async porAppsScript(c) {
        const { appsScriptUrl, appsScriptSecreto, remitente } = config_1.CONFIG.correo;
        if (!appsScriptUrl)
            throw new Error('Falta APPS_SCRIPT_URL en server/.env');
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
        }
        catch {
            /* respuesta no JSON: Google pidió iniciar sesión o la URL es incorrecta */
        }
        if (!ok)
            throw new Error(`Apps Script respondió ${res.status}: ${texto.slice(0, 200)}`);
        this.log.log(`[apps-script] «${c.asunto}» → ${c.para.join(', ')}`);
    }
};
exports.CorreoService = CorreoService;
exports.CorreoService = CorreoService = __decorate([
    (0, common_1.Injectable)()
], CorreoService);
//# sourceMappingURL=correo.service.js.map