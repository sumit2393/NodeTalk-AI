import { api, type Datasource } from '../api';

// Datasource repository: keeps file ingestion and indexing calls out of UI state code.
export const datasourceRepository = {
  list: (token: string): Promise<Datasource[]> => api.listDatasources(token),
  upload: (token: string, file: File): Promise<Datasource> =>
    api.uploadDatasource(token, file),
  embed: (token: string, datasourceId: string): Promise<void> =>
    api.embedDatasource(token, datasourceId),
};
