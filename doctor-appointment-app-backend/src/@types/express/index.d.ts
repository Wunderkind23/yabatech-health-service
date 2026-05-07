import { DecodedToken } from '../../interfaces/auth';
import { ReqQueryOptions } from '../../interfaces/common.interface';

declare global {
  namespace Express {
    export interface Request {
      queryOpts?: ReqQueryOptions;
      paramIds?: {
        [key: string]: number;
      };
      user?: DecodedToken;
      permissions?: string[];
    }
  }
}
