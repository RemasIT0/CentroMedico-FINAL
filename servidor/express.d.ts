// para que TypeScript sepa que existe req.usuario
import type { UsuarioSesion } from './tipos.ts';

declare global {
  namespace Express {
    interface Request {
      usuario: UsuarioSesion;
    }
  }
}
