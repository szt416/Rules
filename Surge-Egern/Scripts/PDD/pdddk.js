// 拼多多百亿补贴会员打卡 · Surge iOS 6
// 依据 TG@ZenMoFiShi 的 Quantumult X 脚本 v1.0.0 适配
// https://github.com/ZenmoFeiShi/Qx/blob/main/pdddk.js
// 仅用于本人账号。登录信息保存在 Surge 本地存储，打卡请求只发往 m.pinduoduo.net。
// 关闭模块不会清除存储。如需删除登录信息，请清理 pdd_checkin_v1。
const key = "pdd_checkin_v1";
const host = "https://m.pinduoduo.net";
const base = host + "/proxy/api/api/brand-burberry/bybt_point/";
const page = host + "/tandy_vase.html?__rp_name=xbrand_points_landing&access_from=home&anchor_module=point_sign_module";
// v1.4.0 · 编辑器可带模拟请求，必须优先识别启动方式。
const editor = typeof $trigger !== "undefined" && $trigger === "editor";
const requestMode = !editor && typeof $request !== "undefined" && !!$request;
const log = text => console.log("[拼多多打卡 v1.4.0] " + text);
let result = {};
let phase = "读取登录状态";
function tip(status, detail = "") {
  result = {title: "拼多多打卡", content: [status, detail].filter(Boolean).join("\n")};
  log(result.content);
  try {
    $notification.post("拼多多打卡", "", result.content);
  } catch (_) {
    log("未能调用系统通知，请以本次控制台结果为准。");
  }
}
const login = "请将模块参数 capture 设为 true，打开百亿补贴会员打卡页，获取成功后改回 false。";
const read = () => JSON.parse($persistentStore.read(key) || "null");

const input = typeof $argument === "string" ? $argument.trim() : "";
const capture = /^capture\s*=\s*true$/i.test(input) ? "on" :
  /^capture\s*=\s*false$/i.test(input) ? "off" : "unknown";
const statusKey = "pdd_checkin_health_140";
// 只记录状态和时间，不记录账号、参数值、请求头或地址。
function note(code) {
  const now = Date.now();
  let history = {};
  try { history = JSON.parse($persistentStore.read(statusKey) || "{}") || {}; } catch (_) {}
  const confirmed = code === "saved" || code === "same";
  const last = Number(history.confirmedAt) || 0;
  const recent = last > 0 && now >= last && now - last < 60000;
  if (recent && (code === "same" || code === "partial" || code === "seen")) return;
  if (history.code === code && code !== "saved" && now >= history.at && now - history.at < 60000) return;
  const event = {code, at:now, confirmedAt:confirmed ? now : last};
  try {
    if (!$persistentStore.write(JSON.stringify(event), statusKey)) log("诊断状态未能保存。");
  } catch (_) { log("诊断状态未能保存。"); }
  if (code === "same") tip("本机已有相同登录信息", "无需重复保存。可将 capture 改回 false，运行手动打卡验证。");
  if (code === "partial") log("请求已匹配，登录信息尚不完整。");
  if (code === "seen") log("请求已匹配，本次未确认新的登录信息。");
  if (code === "failed") tip("登录状态保存失败", "请运行「拼多多-检查状态」。");
}
function update(r) {
  // 仅允许模块明确开启获取。缺省、关闭或未替换的参数均直接放行。
  if (capture !== "on") return;
  const api = /^https:\/\/api\.pinduoduo\.com\/api\//.test(r.url);
  if (!api && !/^https:\/\/(?:m\.pinduoduo\.net|mobile\.yangkeduo\.com)\//.test(r.url)) return;
  const h = Object.create(null);
  for (const k in r.headers) h[k.toLowerCase()] = String(r.headers[k] || "");
  const c = Object.create(null);
  for (const entry of (h.cookie || "").split(";")) {
    const i = entry.indexOf("=");
    if (i > 0) c[entry.slice(0,i).trim()] = entry.slice(i+1).trim();
  }
  const id = (r.url.match(/[?&]pdduid=([1-9]\d*)(?:[&#]|$)/) || [])[1] || c.pdd_user_id;
  const uid = /^[1-9]\d*$/.test(id || "") ? id : "";
  const token = (h.accesstoken || "").trim() || (!api && c.PDDAccessToken) || "";
  const old = read() || {};
  const changed = uid && old.uid && uid !== old.uid;
  const s = changed ? {} : {...old};
  if (uid) s.uid = uid;
  if (token) s.token = token;
  if (!api && c.pdd_user_uin) s.uin = c.pdd_user_uin;
  if (!api && /iPhone|iPad|Android/i.test(h["user-agent"] || "")) s.ua = h["user-agent"];
  if ((h["anti-token"] || "").length >= 20) s.anti = h["anti-token"];
  if (h.referer?.startsWith(host + "/") && /xbrand_points_landing|tandy_vase/.test(h.referer)) s.page = h.referer;
  const writeNeeded = JSON.stringify(old) !== JSON.stringify(s);
  if (writeNeeded && !$persistentStore.write(JSON.stringify(s), key)) return note("failed");
  if (!s.uid || !s.token) return note("partial");
  if (!old.uid || !old.token || changed || old.token !== s.token) {
    note("saved");
    return tip(old.token ? "CK 已更新" : "CK 获取成功", "请将模块参数 capture 改回 false。定时打卡会继续运行。");
  }
  note(token && token === old.token ? "same" : "seen");
}

function post(s, name) {
  log(phase + "…");
  const headers = {"Content-Type":"application/json", Cookie:"PDDAccessToken=" + s.token + "; pdd_user_id=" + s.uid + (s.uin ? "; pdd_user_uin=" + s.uin : ""),
    Origin:host, Referer:s.page || page, "p-mode":"1"};
  if (s.ua) headers["User-Agent"] = s.ua;
  if (s.anti) headers["anti-token"] = s.anti;
  const body = name === "index" ? {access_from:"home"} : {is_draw:false};
  body.isPostRisk = true;
  return new Promise((resolve, reject) => {
    $httpClient.post({
      url:base + name + "?pdduid=" + encodeURIComponent(s.uid),
      headers, body:JSON.stringify(body), timeout:18,
      "auto-redirect":false, "auto-cookie":false
    }, (err, res, raw) => {
      if (err || !res) return reject("网络请求失败");
      log(phase + " HTTP " + Number(res.status));
      let j;
      try { j = JSON.parse(raw); } catch (_) {}
      const code = Number(j?.error_code ?? j?.errorCode ?? 0);
      if (res.status === 401 || [40001,40003,43058].includes(code)) {
        try { if (read()?.token === s.token) $persistentStore.write(null, key); } catch (_) {}
        return reject("登录已失效。" + login);
      }
      if ([54001,54002,54003,43042,10018].includes(code)) return reject("请在拼多多内完成验证");
      if (!j && res.status === 200) return reject("未收到有效的 JSON 响应，请在拼多多内确认。");
      if (!j || res.status !== 200 || j.success === false || code) {
        const msg = j?.error_msg || j?.errorMsg || j?.message || "";
        if (/已打卡|已签到/.test(msg)) return reject("今日已打卡");
        return reject("请在拼多多内查看，错误码 " + (code || res.status));
      }
      resolve(j.result || j.data || {});
    });
  });
}

function state(r) {
  const m = r.signIn || r.sign_in || {};
  const a = m.sevenSignItemList || m.seven_sign_item_list || [];
  const t = a.find(x => x.todayItem || x.today_item) ||
            a.find(x => [0,3].includes(Number(x.status)));
  if (t?.isDraw || t?.is_draw) return "抽奖日，已跳过";
  const v = Number(t ? (t.status ?? -1) : (m.signBtnStatus ?? m.sign_btn_status ?? -1));
  if (v === 0) return "可打卡";
  if (t ? [1,3].includes(v) : v > 0) return "今日已打卡";
  return "暂未确认打卡状态";
}

function summary(r) {
  const m = r.signIn || r.sign_in || {};
  const number = value => /^\d{1,12}$/.test(String(value)) ? Number(value) : null;
  const p = number(r.point ?? r.userPoint);
  const d = number(m.signInStatus ?? m.sign_in_status);
  return [p != null ? "积分 " + p : "", d != null ? "连续打卡 " + d + " 天" : ""].filter(Boolean).join("\n");
}
async function run() {
  if (requestMode) return update($request);
  log(editor ? "编辑器运行" : (typeof $cronexp !== "undefined" ? "定时任务运行" : "手动运行"));
  const s = read();
  if (!s?.uid || !s?.token) return tip("登录信息不完整，未发起打卡请求", login);
  log("已读取本机登录信息");
  phase = "查询打卡状态";
  const first = await post(s, "index");
  const status = state(first);
  if (status !== "可打卡") return tip(status, summary(first));
  if (read()?.uid !== s.uid || read()?.token !== s.token) return tip("账号已更换，已停止");
  phase = "提交打卡";
  await post(s, "manual_sign");
  phase = "复查打卡状态";
  await new Promise(ok => setTimeout(ok, 1000));
  const last = await post(s, "index");
  if (state(last) !== "今日已打卡") return tip("已提交，请在拼多多内确认");
  tip("打卡成功",summary(last));
}
run().catch(e => {
  if (requestMode) {
    if (capture === "on") note("failed");
    log("未能更新登录状态，本次请求已放行。");
    return;
  }
  const reason = typeof e === "string" ? e : "脚本执行异常";
  const hint = phase === "复查打卡状态" ? "打卡已提交，请在拼多多内确认。" : "";
  tip(phase + " · " + reason, hint);
}).finally(() => $done(requestMode ? {} : result));
