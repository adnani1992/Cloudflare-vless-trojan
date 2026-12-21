const K = new Uint32Array([
0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2
]);
const INITIAL = new Uint32Array([0xc1059ed8,0x367cd507,0x3070dd17,0xf70e5939,0xffc00b31,0x68581511,0x64f98fa7,0xbefa4fa4]);
const rotr = (x,n) => (x >>> n) | (x << (32-n));

export function sha224Hex(value) {
  if (typeof value !== "string" || value.length === 0 || value.length > 512) return null;
  const source = new TextEncoder().encode(value);
  const paddedLength = Math.ceil((source.length + 9) / 64) * 64;
  const padded = new Uint8Array(paddedLength);
  padded.set(source);
  padded[source.length] = 0x80;
  const bitLength = source.length * 8;
  const view = new DataView(padded.buffer);
  view.setUint32(paddedLength - 8, Math.floor(bitLength / 0x100000000), false);
  view.setUint32(paddedLength - 4, bitLength >>> 0, false);

  const hash = new Uint32Array(INITIAL);
  const words = new Uint32Array(64);
  for (let offset=0; offset<paddedLength; offset+=64) {
    for (let i=0;i<16;i++) words[i]=view.getUint32(offset+i*4,false);
    for (let i=16;i<64;i++) {
      const x=words[i-15], y=words[i-2];
      const s0=rotr(x,7)^rotr(x,18)^(x>>>3);
      const s1=rotr(y,17)^rotr(y,19)^(y>>>10);
      words[i]=(words[i-16]+s0+words[i-7]+s1)>>>0;
    }
    let [a,b,c,d,e,f,g,h]=hash;
    for (let i=0;i<64;i++) {
      const s1=rotr(e,6)^rotr(e,11)^rotr(e,25);
      const ch=(e&f)^(~e&g);
      const t1=(h+s1+ch+K[i]+words[i])>>>0;
      const s0=rotr(a,2)^rotr(a,13)^rotr(a,22);
      const maj=(a&b)^(a&c)^(b&c);
      const t2=(s0+maj)>>>0;
      h=g;g=f;f=e;e=(d+t1)>>>0;d=c;c=b;b=a;a=(t1+t2)>>>0;
    }
    hash[0]=(hash[0]+a)>>>0;hash[1]=(hash[1]+b)>>>0;hash[2]=(hash[2]+c)>>>0;hash[3]=(hash[3]+d)>>>0;
    hash[4]=(hash[4]+e)>>>0;hash[5]=(hash[5]+f)>>>0;hash[6]=(hash[6]+g)>>>0;hash[7]=(hash[7]+h)>>>0;
  }
  return Array.from(hash.slice(0,7),x=>x.toString(16).padStart(8,"0")).join("");
}

function equalBytes(a,b){if(a.length!==b.length)return false;let d=0;for(let i=0;i<a.length;i++)d|=a[i]^b[i];return d===0;}
function publicIpv4(o){const[a,b,c]=o;if(a===0||a===10||a===127||a>=224)return false;if(a===169&&b===254)return false;if(a===172&&b>=16&&b<=31)return false;if(a===192&&(b===168||(b===0&&(c===0||c===2))))return false;if(a===100&&b>=64&&b<=127)return false;if(a===198&&(b===18||b===19||(b===51&&c===100)))return false;if(a===203&&b===0&&c===113)return false;return true;}
function publicIpv6(b){if(b.every(x=>x===0)||b.slice(0,15).every(x=>x===0)&&b[15]===1)return false;if((b[0]&0xfe)===0xfc||b[0]===0xfe&&(b[1]&0xc0)===0x80||b[0]===0xff)return false;if(b.slice(0,10).every(x=>x===0)&&b[10]===0xff&&b[11]===0xff)return false;if(b[0]===0x20&&b[1]===0x01&&b[2]===0x0d&&b[3]===0xb8)return false;return true;}
function validDomain(h){if(typeof h!=="string"||h.length<1||h.length>253)return false;const n=h.endsWith(".")?h.slice(0,-1):h;if(!n||n.toLowerCase()==="localhost"||/\.(localhost|local|internal|test|invalid|example)$/i.test(n))return false;return n.split(".").every(l=>l.length>0&&l.length<=63&&/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/i.test(l));}
const incomplete=()=>({status:"incomplete"}), invalid=reason=>({status:"invalid",reason});

export function parseTrojanRequest(input,password) {
  if (!(input instanceof Uint8Array)) return invalid("invalid_buffer");
  const digest=sha224Hex(password);
  if (!digest) return invalid("server_password_not_configured");
  const auth=new TextEncoder().encode(digest+"\r\n");
  if (input.length<auth.length) return incomplete();
  if (!equalBytes(input.subarray(0,auth.length),auth)) return invalid("authentication_failed");
  let offset=auth.length;
  if (input.length<offset+1) return incomplete();
  const command=input[offset++];
  if (command!==1) return invalid("unsupported_command_tcp_only");
  if (input.length<offset+1) return incomplete();
  const type=input[offset++];
  let host;
  if(type===1){
    if(input.length<offset+4)return incomplete();
    const octets=Array.from(input.subarray(offset,offset+4));
    if(!publicIpv4(octets))return invalid("non_public_destination");
    host=octets.join(".");offset+=4;
  }else if(type===3){
    if(input.length<offset+1)return incomplete();
    const length=input[offset++];
    if(length<1||length>253)return invalid("invalid_domain_length");
    if(input.length<offset+length)return incomplete();
    try{host=new TextDecoder("utf-8",{fatal:true}).decode(input.subarray(offset,offset+length));}catch{return invalid("invalid_domain_encoding");}
    if(!validDomain(host))return invalid("invalid_or_non_public_domain");
    host=host.toLowerCase();offset+=length;
  }else if(type===4){
    if(input.length<offset+16)return incomplete();
    const bytes=input.subarray(offset,offset+16);
    if(!publicIpv6(bytes))return invalid("non_public_destination");
    const groups=[];for(let i=0;i<16;i+=2)groups.push(((bytes[i]<<8)|bytes[i+1]).toString(16));
    host=groups.join(":");offset+=16;
  }else return invalid("unsupported_address_type");
  if(input.length<offset+4)return incomplete();
  const port=(input[offset]<<8)|input[offset+1];offset+=2;
  if(port<1||port===25)return invalid("blocked_port");
  if(input[offset]!==0x0d||input[offset+1]!==0x0a)return invalid("invalid_trailing_crlf");
  offset+=2;
  return {status:"ok",command:"tcp",host,port,initialPayload:input.slice(offset)};
}
