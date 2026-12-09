/* Le cuenta a TypeScript que, después de requiereSesion (seguridad/sesion.ts),
   cada pedido trae el usuario con sesión abierta en req.usuario. */
import type { UsuarioSesion } from './tipos.ts';

declare global {
  namespace Express {
    interface Request {
      usuario: UsuarioSesion;
    }
  }
}
