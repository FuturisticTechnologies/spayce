import { AwsClient } from "https://esm.sh/aws4fetch@1.0.20";

// Structured JSON logs: always written to stdout, and shipped to CloudWatch Logs when
// AWS_ACCESS_KEY_ID / AWS_SECRET_ACCESS_KEY / AWS_REGION / CW_LOG_GROUP are set as function secrets.
type Level = "info" | "warn" | "error";

const region = Deno.env.get("AWS_REGION");
const group = Deno.env.get("CW_LOG_GROUP");
const key = Deno.env.get("AWS_ACCESS_KEY_ID");
const secret = Deno.env.get("AWS_SECRET_ACCESS_KEY");
const aws = region && group && key && secret
  ? new AwsClient({ accessKeyId: key, secretAccessKey: secret, region, service: "logs" })
  : null;

async function cw(action: string, body: Record<string, unknown>) {
  return aws!.fetch(`https://logs.${region}.amazonaws.com/`, {
    method: "POST",
    headers: { "Content-Type": "application/x-amz-json-1.1", "X-Amz-Target": `Logs_20140328.${action}` },
    body: JSON.stringify(body),
  });
}

async function ship(fn: string, line: string) {
  const stream = `${fn}/${new Date().toISOString().slice(0, 10)}`;
  await cw("CreateLogStream", { logGroupName: group, logStreamName: stream }); // 400 if it exists: fine
  await cw("PutLogEvents", {
    logGroupName: group,
    logStreamName: stream,
    logEvents: [{ timestamp: Date.now(), message: line }],
  });
}

export function traceIdFrom(req: Request): string | undefined {
  return req.headers.get("x-amzn-trace-id")?.match(/Root=([^;]+)/)?.[1] ??
    req.headers.get("x-request-id") ?? undefined;
}

export function log(fn: string, level: Level, msg: string, fields: Record<string, unknown> = {}) {
  const line = JSON.stringify({ level, msg, service: `edge-${fn}`, ts: new Date().toISOString(), ...fields });
  if (level === "error") console.error(line);
  else console.log(line);
  if (aws) ship(fn, line).catch((e) => console.error(`cloudwatch ship failed: ${e}`));
}
