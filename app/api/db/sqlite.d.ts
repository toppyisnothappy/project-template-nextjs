declare module 'node:sqlite' {
  export class DatabaseSync {
    constructor(path: string, options?: any);
    close(): void;
    exec(sql: string): void;
    prepare(sql: string): {
      run(...params: any[]): any;
      all(...params: any[]): any[];
      get(...params: any[]): any;
    };
  }
}
