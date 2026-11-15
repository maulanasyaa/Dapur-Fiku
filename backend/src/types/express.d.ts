declare namespace Express {
  interface Request {
    id?: string;
    validated?: any;
    user?: { id: string; role: string };
  }
}
