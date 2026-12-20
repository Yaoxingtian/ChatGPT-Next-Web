export type Story = {
  title: string;
  time: string;
  tag: string;
  source: string;
  url: string;
  important: boolean;
  summary?: string;
};

export type Outlook = {
  institution: string;
  date: string;
  title: string;
  summary: string;
  url: string;
  tag: string;
};

export type CalendarEvent = {
  time: string;
  title: string;
  region: string;
  url: string;
  source: string;
  importance: number;
  previous?: string;
  actual?: string;
};

export const economies = {
  US: ["美国", "联邦基金目标区间中值"],
  CN: ["中国", "一年期贷款市场报价利率"],
  XM: ["欧元区", "存款便利利率"],
  JP: ["日本", "隔夜拆借目标利率"],
  GB: ["英国", "银行利率"],
};

export type Observation = { date: string; value: number };
export type Macro = Partial<Record<keyof typeof economies, Observation[]>>;

export type Brief = {
  news: Story[];
  outlooks: Outlook[];
  events: CalendarEvent[];
  updatedAt: string | null;
  rates?: Macro;
  inflation?: Macro;
};

// Dated snapshot, not a rolling set of relative dates. Times are Beijing time.
const news: Story[] = [
  {
    title: "国是论坛聚焦“十五五”时期民营企业发展环境",
    time: "2026-12-20T15:56:49+08:00",
    tag: "宏观",
    source: "中国新闻网",
    url: "https://www.chinanews.com.cn/cj/2026/12-20/10751972.shtml",
    important: false,
  },
  {
    title: "中国经济年会解读来年扩大内需、投资于人的政策方向",
    time: "2026-12-20T15:24:51+08:00",
    tag: "政策",
    source: "央视新闻",
    url: "https://www.chinanews.com.cn/cj/2026/12-20/10751965.shtml",
    important: true,
  },
  {
    title: "前11个月长三角进出口额达19.02万亿元，同比增长22.9%",
    time: "2026-12-20T14:06:42+08:00",
    tag: "宏观",
    source: "央视新闻",
    url: "https://www.chinanews.com.cn/cj/2026/12-20/10751945.shtml",
    important: false,
  },
  {
    title: "中央农村工作会议部署2027年农业农村工作",
    time: "2026-12-20T12:15:09+08:00",
    tag: "政策",
    source: "新华社",
    url: "https://www.chinanews.com.cn/gn/2026/12-20/10751870.shtml",
    important: false,
  },
  {
    title: "胡塞武装称将把沙特红海沿岸港口列为打击目标",
    time: "2026-12-20T12:05:42+08:00",
    tag: "地缘",
    source: "中国新闻网",
    url: "https://www.chinanews.com.cn/gj/2026/12-20/10751866.shtml",
    important: true,
  },
  {
    title: "中央经济工作会议提出适当扩大进口，促进贸易平衡",
    time: "2026-12-19T22:33:47+08:00",
    tag: "政策",
    source: "新华社",
    url: "https://www.chinanews.com.cn/cj/2026/12-19/10751817.shtml",
    important: true,
  },
  {
    title: "国家邮政局：前11个月全国快递业务量同比增长3.5%",
    time: "2026-12-19T21:47:38+08:00",
    tag: "宏观",
    source: "央视网",
    url: "https://www.chinanews.com.cn/cj/2026/12-19/10751802.shtml",
    important: false,
  },
  {
    title: "安理会决定联黎部队于12月31日结束任务并开始撤离",
    time: "2026-12-18T20:00:00+08:00",
    tag: "地缘",
    source: "联合国新闻",
    url: "https://news.un.org/zh/story/2026/12/1143387",
    important: false,
  },
  {
    title: "国际原子能机构关注扎波罗热核电站柴油运输安全",
    time: "2026-12-18T20:00:00+08:00",
    tag: "地缘",
    source: "联合国新闻",
    url: "https://news.un.org/zh/story/2026/12/1143384",
    important: false,
  },
  {
    title: "11月全国规上工业增加值同比实际增长4.6%",
    time: "2026-12-15T10:00:00+08:00",
    tag: "宏观",
    source: "国家统计局",
    url: "https://www.stats.gov.cn/sj/zxfb/202612/t20261215_1966083.html",
    important: true,
  },
  {
    title: "11月社会消费品零售总额同比增长0.5%，除汽车外增长2.8%",
    time: "2026-12-15T10:00:00+08:00",
    tag: "宏观",
    source: "国家统计局",
    url: "https://www.stats.gov.cn/sj/zxfb/202612/t20261215_1966080.html",
    important: false,
  },
  {
    title: "美联储加息25个基点，联邦基金利率目标区间升至4%至4.25%",
    time: "2026-12-10T03:00:00+08:00",
    tag: "政策",
    source: "美联储",
    url: "https://www.federalreserve.gov/newsevents/pressreleases/monetary20261209a.htm",
    important: true,
  },
];

// Publication dates follow the reports. Keep each forecast tied to its edition.
const outlooks: Outlook[] = [
  {
    institution: "欧洲央行",
    date: "2026-12-17",
    title: "欧元区通胀或在2027年一季度见顶",
    summary:
      "欧元体系工作人员预计，能源价格推高短期通胀，2027年全年调和消费价格指数（HICP）涨幅为3.1%，2028年回落至2.3%。",
    url: "https://www.ecb.europa.eu/press/projections/html/ecb.projections202612_eurosystemstaff~871a29237f.en.html",
    tag: "通胀",
  },
  {
    institution: "美联储",
    date: "2026-12-09",
    title: "美国2027年经济增速预测中位数上调至2.5%",
    summary:
      "12月议息会议参与者对2027年四季度实际GDP同比增速的预测中位数为2.5%，较9月上调0.1个百分点；同期PCE通胀预测中位数为2.4%。",
    url: "https://www.federalreserve.gov/monetarypolicy/fomcprojtabl20261209.htm",
    tag: "美国",
  },
  {
    institution: "经合组织（OECD）",
    date: "2026-12-04",
    title: "人工智能投资支撑全球增长，能源成本挤压购买力",
    summary:
      "经合组织预计全球经济2026年增长3.2%，2027年和2028年均增长3.3%。能源库存下降和财政空间收窄令各国应对冲击的余地减少。",
    url: "https://www.oecd.org/en/publications/oecd-economic-outlook-volume-2026-issue-2_7d1b78b8-en.html",
    tag: "全球",
  },
  {
    institution: "国际货币基金组织（IMF）",
    date: "2026-10-13",
    title: "《世界经济展望》预计2027年全球增速回升至3.4%",
    summary:
      "IMF预计全球经济2026年增长3.1%，2027年增长3.4%。冲突升级、贸易摩擦及市场重估人工智能投资回报是主要下行风险。",
    url: "https://www.imf.org/en/publications/weo/issues/2026/10/13/world-economic-outlook-october-2026",
    tag: "全球",
  },
  {
    institution: "世界银行",
    date: "2026-10-06",
    title: "世界银行预计中国经济2027年增长4.3%",
    summary:
      "《东亚与太平洋地区经济半年报》指出，就业市场偏弱、房地产调整和部分行业盈利能力较低，可能继续制约中国的消费和投资。",
    url: "https://thedocs.worldbank.org/en/doc/d8eea349d4dd72bf141c42beb3b2b129-0070062026/original/EAPEU-Oct-2026.pdf",
    tag: "中国",
  },
];

export const nbs = {
  region: "中国",
  source: "国家统计局",
  url: "https://www.stats.gov.cn/sj/fbrc/bnxxfb/",
};

export const bea = {
  region: "美国",
  source: "美国经济分析局",
  url: "https://www.bea.gov/news/schedule",
};

const events: CalendarEvent[] = [
  {
    ...bea,
    time: "2026-12-23T21:30:00+08:00",
    title: "三季度 GDP 第三次估算",
    importance: 3,
  },
  {
    ...bea,
    time: "2026-12-23T21:30:00+08:00",
    title: "11月个人收入与支出（含 PCE 物价指数）",
    importance: 3,
  },
  {
    ...nbs,
    time: "2026-12-27T09:30:00+08:00",
    title: "工业经济效益月度报告",
    importance: 2,
  },
  {
    region: "美国",
    source: "美联储",
    url: "https://www.federalreserve.gov/newsevents/2026-december.htm",
    time: "2026-12-31T03:00:00+08:00",
    title: "12月联邦公开市场委员会（FOMC）会议纪要",
    importance: 3,
  },
  {
    ...nbs,
    time: "2026-12-31T09:30:00+08:00",
    title: "采购经理指数（PMI）月度报告",
    importance: 3,
  },
  {
    ...bea,
    time: "2027-01-07T21:30:00+08:00",
    title: "11月货物与服务贸易",
    importance: 2,
  },
  {
    ...bea,
    time: "2027-01-28T21:30:00+08:00",
    title: "四季度 GDP 初值",
    importance: 3,
  },
  {
    ...bea,
    time: "2027-01-28T21:30:00+08:00",
    title: "12月个人收入与支出（含 PCE 物价指数）",
    importance: 3,
  },
];

export const initialBrief: Brief = { news, outlooks, events, updatedAt: null };
