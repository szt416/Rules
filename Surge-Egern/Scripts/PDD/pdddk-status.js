// 拼多多 v1.4.0 · 只读检查。本脚本不会发起网络请求、打卡、显示登录信息或写入存储。
(function () {
const input = typeof $argument === "string" ? $argument.trim() : "";
const capture = /^capture\s*=\s*true$/i.test(input) ? "on" :
  /^capture\s*=\s*false$/i.test(input) ? "off" : "unknown";
const statusKey = "pdd_checkin_health_140";
const lines = ["拼多多 v1.4.0"];
lines.push(capture === "on" ? "capture 已开启" : capture === "off" ? "capture 已关闭" :
  input ? "capture 参数无效，请填写 true 或 false" : "未传入参数，请从脚本列表运行「拼多多-检查状态」");
let complete = false;
try {
  const s=JSON.parse($persistentStore.read("pdd_checkin_v1") || "null");
  complete=!!(s && s.uid && s.token);
  lines.push(complete ? "本机登录信息齐全，有效性未验证" : s ? "本机登录信息不完整" : "本机没有登录记录");
} catch (_) { lines.push("本机登录记录无法读取"); }
const states = {
  saved:"已保存登录信息",
  same:"登录信息与本机记录相同",
  partial:"匹配到请求，登录信息尚不完整",
  seen:"匹配到请求，本次没有确认新的登录信息",
  failed:"本机登录记录读取或保存失败"
};
try {
  const h=JSON.parse($persistentStore.read(statusKey) || "{}") || {};
  if (Object.prototype.hasOwnProperty.call(states,h.code) && Number.isFinite(h.at)) {
    lines.push("上次处理 " + new Date(h.at).toLocaleString(),states[h.code]);
    if (h.confirmedAt && h.confirmedAt !== h.at && Number.isFinite(h.confirmedAt))
      lines.push("上次确认 " + new Date(h.confirmedAt).toLocaleString());
  } else lines.push("本版暂无开启获取后的请求记录");
} catch (_) { lines.push("未能读取上次处理状态"); }
if (complete) lines.push("可关闭 capture，运行「拼多多-手动打卡」验证。");
else if (capture === "on") lines.push("打开百亿补贴会员打卡页后再检查，注意上次处理时间。");
const content=lines.join("\n");
console.log(content);
try { $notification.post("拼多多检查状态","",content); } catch (_) {}
$done({title:"拼多多检查状态",content});
})();
