/** Carga `.env` local y el de la raíz del monorepo. */
import { config } from 'dotenv';

config({ path: '.env' });
config({ path: '../../.env' });
