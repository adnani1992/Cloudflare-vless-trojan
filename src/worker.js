import { connect } from "cloudflare:sockets";
import { createWorker, readiness } from "./worker-core.js";

export default createWorker(connect);
export { readiness };
