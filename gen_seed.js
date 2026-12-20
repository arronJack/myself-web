/* 一次性脚本：把现有静态站的 projects.js / posts.js 转成后端种子 JSON */
const fs = require("fs");
const path = require("path");

global.window = {};
const dataDir = "C:/Users/xiaozhi/WorkBuddy/2026-10-27-10-10-47/assets/data";
require(path.join(dataDir, "projects.js"));
require(path.join(dataDir, "posts.js"));

const outDir = "E:/AI block/my-web/backend/src/main/resources/seed";

const featured = new Set([
  "PASM 认知智能体引擎",
  "PASM Studio / 小U",
  "BlackWarrior 黑武士",
  "霖云智学 / AIstudy（学习网）",
  "智创岛（AI 创业 / 兼职指南平台）",
  "金管家 · 防伪溯源查询系统"
]);

function slugify(s) {
  return String(s || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const seen = new Set();
const projects = (window.PROJECTS || []).map((p, i) => {
  let slug = slugify(p.en) || slugify(p.name) || "project-" + i;
  let base = slug, n = 2;
  while (seen.has(slug)) slug = base + "-" + n++;
  seen.add(slug);
  return {
    slug,
    name: p.name,
    en: p.en || "",
    icon: p.icon || "",
    badge: p.badge || "prod",
    badgeText: p.badgeText || "",
    description: p.desc || "",
    tech: (p.tech || []).join(", "),
    gitee: p.gitee || "",
    github: p.github || "",
    note: p.note || "",
    featured: featured.has(p.name),
    sortOrder: i
  };
});

const columns = [
  {
    icon: "🐍",
    title: "《用 Python 玩转 AI》",
    meta: "CSDN 专栏 · Python × AI 实战",
    description:
      "从环境搭建、数据处理到模型调用与智能体开发，用 Python 把 AI 真正玩起来：可复现的代码、踩坑笔记与工程化经验。",
    url: "https://blog.csdn.net/kinghog/category_13215003.html",
    platform: "CSDN",
    sortOrder: 0
  },
  {
    icon: "🤖",
    title: "《AI 智能体实战从 0 到 1：Manus 等多平台与多智能体协同》",
    meta: "CSDN 专栏 · 多智能体协同",
    description:
      "拆解 Manus 等多平台智能体的设计思路，讲清多智能体如何分工、编排、协同与自验证；结合 PASM 实战，带你从 0 到 1 造出能落地的智能体系统。",
    url: "https://blog.csdn.net/kinghog/category_13215060.html",
    platform: "CSDN",
    sortOrder: 1
  }
];

fs.writeFileSync(path.join(outDir, "projects.json"), JSON.stringify(projects, null, 2), "utf8");
fs.writeFileSync(path.join(outDir, "columns.json"), JSON.stringify(columns, null, 2), "utf8");

console.log("projects:", projects.length, "featured:", projects.filter((p) => p.featured).length);
console.log("columns:", columns.length);
console.log("POSTS available in source:", (window.POSTS || []).length);
