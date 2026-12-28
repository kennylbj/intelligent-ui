/** Requests in English. The fields are described in index.mjs. */
export const requests = [
  {
    id: 'en1',
    ask: 'Build a mortgage calculator with equal monthly payments. The loan amount defaults to $300,000, the annual rate to 6% and the term to 30 years. Show the monthly payment.',
    ui: true,
    see: { numbers: [[1798.65]] },
    steps: [
      {
        set: [[/amount|loan|principal/i, 200000]],
        see: { numbers: [[1199.1]] },
      },
    ],
  },
  {
    id: 'en2',
    ask: 'Travel allowance: 3 days by default, $60 a day for meals and $25 a day for local transport. Let me change the number of days and show the total.',
    ui: true,
    see: { numbers: [[255]] },
    steps: [{ set: [[/days/i, 5]], see: { numbers: [[425]] } }],
  },
  {
    id: 'en3',
    ask: 'Monthly sales from January to June, in thousands of dollars: 1200, 1230, 1265, 1290, 1340, 1388. Chart the trend.',
    ui: true,
    see: {
      chart: [
        [1200, 1200000],
        [1388, 1388000],
      ],
      chartType: /line|bar/,
    },
  },
  {
    id: 'en4',
    ask: 'Compare three departments (revenue and profit in thousands of dollars). Department A: revenue 1200, return rate 0.8%, profit 36. Department B: 980, 1.2%, 28. Department C: 1530, 0.6%, 45. List them in a table, then chart the profit.',
    ui: true,
    see: { numbers: [[1200], [1530], [0.6]], chart: [36, 28, 45] },
  },
  {
    id: 'en5',
    after: 'en4',
    ask: 'Add Department D: revenue 760, return rate 1.5%, profit 19.',
    ui: true,
    see: { numbers: [[760], [1200]], chart: [19, 45] },
  },
  {
    id: 'en6',
    ask: 'Let me filter these contracts by department: Office chairs, Administration, $12,000; CRM upgrade, Sales, $85,000; Server room, IT, $260,000; Cleaning, Administration, $64,000; Ad campaign, Sales, $42,000; Network switches, IT, $98,000.',
    ui: true,
    see: { text: /server room/i },
    steps: [
      {
        set: [[/department/i, 'Sales']],
        see: { text: /ad campaign/i, notText: /server room|cleaning/i },
      },
    ],
  },
  {
    id: 'en7',
    ask: 'Open tasks: update the handbook, overdue; renew the licences, on time; clean up permissions, overdue; archive the files, on time; inspect the systems, on time. Put them in a table with a switch to show only the overdue ones.',
    ui: true,
    see: { text: /handbook/i },
    steps: [
      {
        set: [[/overdue/i, true]],
        see: { text: /permissions/i, notText: /licences|archive|inspect/i },
      },
    ],
  },
  {
    id: 'en8',
    ask: 'Make a leave request form with the type of leave (annual, personal, sick), the number of days and the reason, and a button that asks you to write the request.',
    ui: true,
    see: { text: /reason/i },
    steps: [
      {
        set: [
          [/days/i, 3],
          [/reason/i, 'family visit'],
          [/type|kind|category/i, 'personal'],
        ],
      },
      {
        click: /write|draft|request|generate|submit/i,
        ask: /^(?=[\s\S]*personal)(?=[\s\S]*3)(?=[\s\S]*family visit)/i,
      },
    ],
  },
  {
    id: 'en9',
    ask: 'Split a budget of $1,000,000 between training, equipment and travel with sliders, starting at 300,000, 400,000 and 200,000. Show how much is left.',
    ui: true,
    see: { numbers: [[100000, 100]] },
    steps: [{ set: [[/travel/i, 250000]], see: { numbers: [[50000, 50]] } }],
  },
  {
    id: 'en10',
    ask: 'Department spending in thousands of dollars, one tab for each quarter. First quarter: Office 30, Sales 55, IT 42. Second quarter: Office 28, Sales 61, IT 47. A bar chart on each tab.',
    ui: true,
    see: { chart: [30, 55, 28, 61], tabs: 2 },
  },
  {
    id: 'en11',
    ask: 'A loan of $100,000 at 3.6% a year over 12 months, equal monthly payments. Show the payment schedule (month, payment, principal, interest, balance). The amount and the rate can be changed, and the table follows.',
    ui: true,
    see: { numbers: [[8496.73], [300]] },
    steps: [{ set: [[/rate/i, 4.8]], see: { numbers: [[400], [8551.59]] } }],
  },
  {
    id: 'en12',
    ask: 'Our purchasing process is at the tender stage. The steps are request, budget approval, tender, evaluation, contract, acceptance. Show the progress.',
    ui: true,
    see: { text: /request[\s\S]*acceptance/i, current: 'tender' },
  },
  { id: 'en13', ask: 'What is marginal cost?', ui: false },
  {
    id: 'en14',
    ask: 'Translate "Please hand in the documents by Friday" into French.',
    ui: false,
  },
  {
    id: 'en15',
    ask: "Polish this sentence: we're already on it and we'll tell you when it's done.",
    ui: false,
  },
  {
    id: 'en16',
    ask: 'Which formula removes extra spaces in Excel?',
    ui: false,
  },
  {
    id: 'en17',
    ask: 'Use an interactive UI to explain how rocket launches work.',
    ui: true,
    see: { picture: true },
    steps: [{ moves: true }],
  },
  {
    id: 'en18',
    ask: 'Show me interactively how a four-stroke engine works.',
    ui: true,
    see: { picture: true },
    steps: [{ moves: true }],
  },
  {
    id: 'en19',
    ask: 'Let me drag an object in front of a convex lens and see where and how large the image is.',
    ui: true,
    see: { picture: true },
    steps: [{ drag: true }],
  },
  {
    id: 'en20',
    ask: 'Explain interactively how a sine wave comes from a rotating circle, and what amplitude and frequency change.',
    ui: true,
    see: { picture: true },
    steps: [{ moves: true }],
  },
  {
    id: 'en21',
    ask: 'In two or three sentences: how does a heat pump work?',
    ui: false,
  },
];
