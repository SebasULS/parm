import { Check, Copy, Download, Maximize2, X } from 'lucide-react';
import QRCode from 'qrcode';
import { useEffect, useState } from 'react';
import estrella from '../assets/iso-logoestrella.svg';
import { Encabezado } from '../components/ui';

/** QR para que el jurado (o cualquiera) entre a la página escaneándolo. */
export default function QrPagina({ url: urlServidor }: { url: string }) {
  // FRONT_URL de server/.env; si no está, la dirección desde donde se abrió la página
  const url = (urlServidor || window.location.origin).replace(/\/$/, '');
  const esLocal = /\/\/(localhost|127\.0\.0\.1)(:|$)/.test(url);
  const [imagen, setImagen] = useState('');
  const [copiado, setCopiado] = useState(false);
  const [grande, setGrande] = useState(false);

  useEffect(() => {
    // Corrección de errores alta (H): el logo del centro no impide leerlo
    QRCode.toDataURL(url, { errorCorrectionLevel: 'H', width: 1000, margin: 2, color: { dark: '#1B4A6B', light: '#FFFFFF' } })
      .then(setImagen)
      .catch(() => setImagen(''));
  }, [url]);

  useEffect(() => {
    if (!grande) return;
    const tecla = (e: KeyboardEvent) => e.key === 'Escape' && setGrande(false);
    window.addEventListener('keydown', tecla);
    return () => window.removeEventListener('keydown', tecla);
  }, [grande]);

  const copiar = async () => {
    await navigator.clipboard.writeText(url);
    setCopiado(true);
    window.setTimeout(() => setCopiado(false), 2000);
  };

  const qr = (tamano: string) => (
    <div className={`relative mx-auto ${tamano}`}>
      {imagen && <img src={imagen} alt={`Código QR de ${url}`} className="h-full w-full" draggable={false} />}
      <div className="absolute left-1/2 top-1/2 grid h-[18%] w-[18%] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-xl bg-white p-[2%] shadow">
        <img src={estrella} alt="" className="h-full w-full" draggable={false} />
      </div>
    </div>
  );

  return (
    <div className="animar-entrada">
      <Encabezado
        titulo="QR de la página"
        subtitulo="Muéstralo en pantalla: quien lo escanee entra directo al sistema desde su celular."
        accion={
          <button className="btn-navy" onClick={() => setGrande(true)} disabled={!imagen}>
            <Maximize2 className="h-4 w-4" /> Pantalla completa
          </button>
        }
      />

      <div className="card mx-auto mt-6 max-w-xl overflow-hidden">
        <div className="h-1 bg-lasalle-blue" />
        <div className="p-8 text-center">
          {qr('w-full max-w-sm aspect-square')}
          <div className="mt-6 text-xs uppercase tracking-[0.2em] text-slate-500">Reserva de Espacios · Universidad La Salle</div>
          <div className="mt-2 break-all font-medium text-lasalle-blue">{url}</div>
          {esLocal && (
            <div className="mt-4 rounded-xl bg-amarillo-bg/60 px-4 py-3 text-left text-xs text-amarillo-text">
              Esta dirección solo funciona en tu computadora. Pon el enlace público (Ports de VS Code) en{' '}
              <b>FRONT_URL</b> de <b>server/.env</b> y reinicia la API.
            </div>
          )}
        </div>
        <div className="flex flex-wrap justify-center gap-2 border-t border-lasalle-line bg-fondo px-6 py-4">
          <button className="btn-ghost" onClick={copiar}>
            {copiado ? <Check className="h-4 w-4 text-verde-text" /> : <Copy className="h-4 w-4" />} {copiado ? 'Copiado' : 'Copiar enlace'}
          </button>
          <a className={`btn-ghost ${imagen ? '' : 'pointer-events-none opacity-50'}`} href={imagen} download="QR-Reserva-de-Espacios.png">
            <Download className="h-4 w-4" /> Descargar PNG
          </a>
        </div>
      </div>

      {grande && (
        <div className="fixed inset-0 z-[70] flex flex-col items-center justify-center bg-lasalle-navy p-6 text-white" onClick={() => setGrande(false)}>
          <button className="absolute right-5 top-5 rounded-full p-2 hover:bg-white/10" aria-label="Cerrar">
            <X className="h-6 w-6" />
          </button>
          <div className="text-xs uppercase tracking-[0.3em] text-sky-300">Universidad La Salle</div>
          <div className="mt-1 text-2xl font-bold sm:text-3xl">Escanea para entrar</div>
          <div className="mt-6 rounded-3xl bg-white p-4 shadow-2xl">{qr('h-[min(70vh,80vw)] w-[min(70vh,80vw)]')}</div>
          <div className="mt-5 break-all text-center text-sm text-white/80">{url}</div>
        </div>
      )}
    </div>
  );
}
