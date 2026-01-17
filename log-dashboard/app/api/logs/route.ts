import { NextResponse } from 'next/server';
import { InfluxDB } from '@influxdata/influxdb-client';

export async function GET() {
  const url = 'http://localhost:8086';
  const token = 'my-super-secret-auth-token';
  const org = 'sporton';
  const bucket = 'logs_monitoring';

  const queryApi = new InfluxDB({ url, token }).getQueryApi(org);

  try {
    // 1. QUERY LIST: Ambil 50 data terbaru dari sejarah (start: 0)
    const fluxQueryLogs = `from(bucket: "${bucket}") 
      |> range(start: 0) 
      |> filter(fn: (r) => r._measurement == "logs")
      |> pivot(rowKey:["_time"], columnKey: ["_field"], valueColumn: "_value")
      |> sort(columns: ["_time"], desc: true)
      |> limit(n: 50)`;

    // 2. QUERY COUNT: Menghitung TOTAL record secara agresif
    // Penting: group() menyatukan semua tabel agar count() menghitung total global
    const fluxQueryCount = `from(bucket: "${bucket}") 
      |> range(start: 0) 
      |> filter(fn: (r) => r._measurement == "logs")
      |> group() 
      |> count()`;

    const logs: any[] = [];
    let totalCount = 0;

    // Eksekusi Ambil List Logs
    await new Promise((resolve) => {
      queryApi.queryRows(fluxQueryLogs, {
        next(row, tableMeta) {
          logs.push(tableMeta.toObject(row));
        },
        error(err) { 
          console.error("Logs Error:", err);
          resolve(true); 
        },
        complete() { resolve(true); },
      });
    });

    // Eksekusi Ambil Total Count
    await new Promise((resolve) => {
      queryApi.queryRows(fluxQueryCount, {
        next(row, tableMeta) {
          const obj = tableMeta.toObject(row);
          // Influx menaruh hasil hitung di field _value
          // Kita akumulasikan (ditambah) untuk memastikan tidak ada data grup yang terlewat
          totalCount += (obj._value || 0);
        },
        error(err) { 
          console.error("Count Error:", err);
          resolve(true); 
        },
        complete() { resolve(true); },
      });
    });

    return NextResponse.json({
      history: logs,
      total: totalCount
    });
  } catch (error) {
    console.error("InfluxDB Critical Error:", error);
    return NextResponse.json({ error: 'Failed' }, { status: 500 });
  }
}