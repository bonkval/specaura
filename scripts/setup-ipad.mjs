import { networkInterfaces, hostname } from "node:os";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
const addresses = Object.entries(networkInterfaces())
  .filter(([name]) => !/virtual|vbox|vethernet|loopback/i.test(name))
  .flatMap(([, items]) => items || [])
  .filter(
    (n) =>
      n.family === "IPv4" && !n.internal && !n.address.startsWith("169.254."),
  );
const ip =
  process.argv[2] ||
  addresses.find((a) => a.address !== "192.168.56.1")?.address;
if (!ip || !/^\d{1,3}(\.\d{1,3}){3}$/.test(ip))
  throw Error(
    "Provide this computer’s LAN IPv4 address: npm run setup:ipad -- 192.168.1.7",
  );
const executable =
  process.env.OPENSSL_PATH ||
  (existsSync("C:/Program Files/Git/usr/bin/openssl.exe")
    ? "C:/Program Files/Git/usr/bin/openssl.exe"
    : "openssl");
mkdirSync(".certs", { recursive: true });
mkdirSync("public", { recursive: true });
function run(...args) {
  const result = spawnSync(executable, args, {
    encoding: "utf8",
    windowsHide: true,
  });
  if (result.error || result.status !== 0)
    throw Error(result.error?.message || result.stderr);
}
if (!existsSync(".certs/root-ca.key") || !existsSync(".certs/root-ca.crt"))
  run(
    "req",
    "-x509",
    "-newkey",
    "rsa:3072",
    "-sha256",
    "-nodes",
    "-days",
    "3650",
    "-keyout",
    ".certs/root-ca.key",
    "-out",
    ".certs/root-ca.crt",
    "-subj",
    "/CN=Specaura Local Device Testing",
    "-addext",
    "basicConstraints=critical,CA:TRUE",
    "-addext",
    "keyUsage=critical,keyCertSign,cRLSign",
  );
run(
  "req",
  "-new",
  "-newkey",
  "rsa:2048",
  "-nodes",
  "-keyout",
  ".certs/server.key",
  "-out",
  ".certs/server.csr",
  "-subj",
  `/CN=${ip}`,
);
const ips = [...new Set(["127.0.0.1", ip, ...addresses.map((a) => a.address)])];
writeFileSync(
  ".certs/server.ext",
  `basicConstraints=critical,CA:FALSE\nkeyUsage=critical,digitalSignature,keyEncipherment\nextendedKeyUsage=serverAuth\nsubjectAltName=${ips.map((a) => "IP:" + a).join(",")},DNS:localhost,DNS:${hostname()}\n`,
);
run(
  "x509",
  "-req",
  "-in",
  ".certs/server.csr",
  "-CA",
  ".certs/root-ca.crt",
  "-CAkey",
  ".certs/root-ca.key",
  "-CAcreateserial",
  "-out",
  ".certs/server.crt",
  "-days",
  "365",
  "-sha256",
  "-extfile",
  ".certs/server.ext",
);
run(
  "x509",
  "-in",
  ".certs/root-ca.crt",
  "-outform",
  "DER",
  "-out",
  "public/specaura-ipad-ca.cer",
);
console.log(
  `Showcase: http://${ip}:5173\niPad camera setup: http://${ip}:5173/ipad-setup.html\nHTTPS: https://${ip}:5174\nStart with npm run dev and npm run dev:https in separate terminals.`,
);
