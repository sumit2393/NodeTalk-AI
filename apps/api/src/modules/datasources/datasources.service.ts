import { Upload } from "@aws-sdk/lib-storage";
import { GetObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";
import { v4 as uuidv4 } from "uuid";
import csv from "csv-parser";
import { s3Client } from "../../config/s3";
import { pgPool } from "../../config/database";
import { env } from "../../config/env";
import { resolve } from "path";

export class DatasourceService {
  // CSV File Upload On S3

  async uploadFile(file: Express.Multer.File, orgId: string, userId: string) {
    const filekey = `${orgId}/${uuidv4()}-${file.originalname}`;

    //S3 save
    const upload = new Upload({
      client: s3Client,
      params: {
        Bucket: env.AWS_S3_BUCKET,
        Key: filekey,
        Body: file.buffer,
        ContentType: file.mimetype,
      },
    });
    await upload.done();
    const fileUrl = `${env.AWS_ENDPOINT}/${env.AWS_S3_BUCKET}/${filekey}`;
    //Save DB Record
    const result = (await pgPool.query(
      "INSERT INTO datasources (org_id, user_id, name, file_url, file_type, status) VALUES ($1, $2, $3, $4, 'csv', 'uploaded') RETURNING *",
      [orgId, userId, file.originalname, fileUrl],
    )) as { rows: any[] };
    return result.rows[0];
  }

  // Step2: READ CSV S3 to Find rows

  async parseFile(datasourceId: string, orgId: string) {
  console.log('👉 parseFile called:', datasourceId);

  const ds = await pgPool.query(
    'SELECT * FROM datasources WHERE id = $1 AND org_id = $2',
    [datasourceId, orgId]
  );

  if (ds.rows.length === 0) throw new Error('Datasource not found');

  const datasource = ds.rows[0];

  // THIS LINE IS IMPORTANT — extract fileKey
  const fileKey = datasource.file_url.split(`${env.AWS_S3_BUCKET}/`)[1];
  console.log('👉 fileKey:', fileKey);

  // Download file from S3
  const s3Response = await s3Client.send(
    new GetObjectCommand({
      Bucket: env.AWS_S3_BUCKET,
      Key: fileKey,  // It was empty, that's why there was an error
    })
  );

  // Parse CSV
  const columns: string[] = [];
  const rows: Record<string, any>[] = [];

  await new Promise((resolve, reject) => {
    const stream = s3Response.Body as any;
    stream
      .pipe(csv())
      .on('headers', (headers: string[]) => {
        columns.push(...headers);
      })
      .on('data', (row: Record<string, any>) => {
        rows.push(row);
      })
      .on('end', resolve)
      .on('error', reject);
  });

  // Update database
  await pgPool.query(
    `UPDATE datasources 
     SET status = 'ready', row_count = $1, 
         columns = $2, updated_at = NOW()
     WHERE id = $3`,
    [rows.length, JSON.stringify(columns), datasourceId]
  );

  console.log('👉 rows parsed:', rows.length);
  return rows;
}
  async listDatasources(orgId: string) {
    const result = await pgPool.query(
      `SELECT id, name, status, row_count, columns, created_at
       FROM datasources 
       WHERE org_id = $1 
       ORDER BY created_at DESC`,
      [orgId],
    );
    return result.rows;
  }
}
export const datasourcesService = new DatasourceService();
