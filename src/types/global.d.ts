export {};

declare global {
  interface Error {
    code?: string | number;
    statusCode?: number;
    status?: number;
    payload?: any;
    type?: string;
  }

  interface Window {
    MindCareI18n: any;
    MindCareState: any;
    MindCareApi: any;
    MindCareComponents: any;
    MindCarePagesAuth: any;
    MindCarePagesStudent: any;
    MindCarePagesAssistant: any;
    MindCarePagesStaff: any;
    MindCareApp: any;
    Chart: any;
  }

  namespace Express {
    interface Request {
      user?: any;
      auth?: any;
    }
  }
}
