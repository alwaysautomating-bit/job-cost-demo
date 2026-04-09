import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertTriangle,
  BadgeDollarSign,
  BriefcaseBusiness,
  Hammer,
  ReceiptText,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';

type LaborMode = 'rate' | 'cost';

type FieldKey =
  | 'jobEstimate'
  | 'materialsSpent'
  | 'laborHours'
  | 'hourlyRate'
  | 'laborCost'
  | 'extraCosts'
  | 'targetMargin';

type FormValues = Record<FieldKey, string>;

const currency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
});

const percent = new Intl.NumberFormat('en-US', {
  style: 'percent',
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

const toNumber = (value: string) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

const formatCurrency = (value: number) => currency.format(value);
const formatPercent = (value: number) => percent.format(value / 100);

export default function App() {
  const [laborMode, setLaborMode] = useState<LaborMode>('rate');
  const [values, setValues] = useState<FormValues>({
    jobEstimate: '18500',
    materialsSpent: '6200',
    laborHours: '96',
    hourlyRate: '58',
    laborCost: '5568',
    extraCosts: '900',
    targetMargin: '35',
  });

  const setField = (field: FieldKey, next: string) => {
    setValues((current) => ({ ...current, [field]: next }));
  };

  const metrics = useMemo(() => {
    const revenue = toNumber(values.jobEstimate);
    const materials = toNumber(values.materialsSpent);
    const laborHours = toNumber(values.laborHours);
    const hourlyRate = toNumber(values.hourlyRate);
    const laborCost = laborMode === 'rate' ? laborHours * hourlyRate : toNumber(values.laborCost);
    const extras = toNumber(values.extraCosts);
    const totalCost = materials + laborCost + extras;
    const actualProfit = revenue - totalCost;
    const actualMargin = revenue > 0 ? (actualProfit / revenue) * 100 : 0;
    const targetMargin = toNumber(values.targetMargin);
    const expectedProfit = revenue * (targetMargin / 100);
    const variance = actualProfit - expectedProfit;
    const overrun = totalCost - (revenue - expectedProfit);
    const laborShare = totalCost > 0 ? (laborCost / totalCost) * 100 : 0;
    const materialsShare = totalCost > 0 ? (materials / totalCost) * 100 : 0;
    const extrasShare = totalCost > 0 ? (extras / totalCost) * 100 : 0;
    const breakEvenRate = laborHours > 0 ? Math.max(0, (revenue - materials - extras) / laborHours) : 0;

    const insights: string[] = [];

    if (actualProfit < 0) {
      insights.push(`This job is underwater. You lost ${formatCurrency(Math.abs(actualProfit))} after real costs hit the books.`);
    } else if (actualMargin < targetMargin) {
      insights.push(`You still made money, but landed ${formatPercent(targetMargin - actualMargin)} below your target margin.`);
    } else {
      insights.push(`This one beat your target. You finished ${formatPercent(actualMargin - targetMargin)} above the planned margin.`);
    }

    if (laborShare >= materialsShare && laborShare >= extrasShare) {
      insights.push(`Labor is the biggest drag at ${formatPercent(laborShare)} of total job cost, so tighter hour tracking would move margin fastest.`);
    } else if (materialsShare >= extrasShare) {
      insights.push(`Materials are eating ${formatPercent(materialsShare)} of cost, which suggests markup or purchasing discipline is the first lever.`);
    } else {
      insights.push(`Extra costs are carrying unusual weight at ${formatPercent(extrasShare)} of spend, so change orders or hidden fees are worth reviewing.`);
    }

    if (laborMode === 'rate' && laborHours > 0) {
      if (hourlyRate > breakEvenRate) {
        insights.push(`At ${formatCurrency(hourlyRate)}/hr, labor ran above the ${formatCurrency(breakEvenRate)}/hr break-even pace for this quote.`);
      } else {
        insights.push(`Your break-even labor pace was about ${formatCurrency(breakEvenRate)}/hr, so labor stayed inside the quote structure.`);
      }
    } else if (overrun > 0) {
      insights.push(`Actual costs ran ${formatCurrency(overrun)} over the cost level needed to hold your target margin.`);
    } else {
      insights.push(`You stayed ${formatCurrency(Math.abs(overrun))} under the cost level needed to protect your target margin.`);
    }

    return {
      revenue,
      materials,
      laborCost,
      extras,
      totalCost,
      actualProfit,
      actualMargin,
      expectedProfit,
      variance,
      targetMargin,
      insights: insights.slice(0, 3),
    };
  }, [laborMode, values]);

  const summaryTone =
    metrics.actualProfit < 0 ? 'loss' : metrics.actualMargin < metrics.targetMargin ? 'warning' : 'win';

  return (
    <div className="app-shell">
      <div className="bg-orb bg-orb-one" />
      <div className="bg-orb bg-orb-two" />

      <main className="mx-auto flex min-h-screen w-full max-w-7xl flex-col px-5 py-8 md:px-8 md:py-12">
        <motion.section
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="hero-panel"
        >
          <div className="hero-copy">
            <span className="eyebrow">Contractor Profit Tool</span>
            <h1>Job Profit Reality Check</h1>
            <p>
              Plug in the quote, real spend, labor, and extras to see whether the job actually paid off or quietly
              bled margin.
            </p>
          </div>

          <div className={`profit-callout profit-callout-${summaryTone}`}>
            <div className="callout-icon">
              {summaryTone === 'loss' ? <TrendingDown size={20} /> : summaryTone === 'warning' ? <AlertTriangle size={20} /> : <TrendingUp size={20} />}
            </div>
            <span className="callout-label">Reality Check</span>
            <strong>
              {metrics.actualProfit < 0
                ? `You lost ${formatCurrency(Math.abs(metrics.actualProfit))} on this job`
                : `You cleared ${formatCurrency(metrics.actualProfit)} on this job`}
            </strong>
            <p>
              Actual margin landed at {formatPercent(metrics.actualMargin)} against a {formatPercent(metrics.targetMargin)} target.
            </p>
          </div>
        </motion.section>

        <section className="content-grid">
          <motion.div
            initial={{ opacity: 0, x: -16 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.45, delay: 0.08 }}
            className="panel form-panel"
          >
            <div className="panel-heading">
              <div>
                <span className="eyebrow">Inputs</span>
                <h2>Job numbers</h2>
              </div>
              <BriefcaseBusiness className="panel-icon" size={22} />
            </div>

            <div className="field-grid">
              <Field
                label="Job estimate"
                hint="Quoted revenue or rough contract amount"
                value={values.jobEstimate}
                onChange={(next) => setField('jobEstimate', next)}
              />
              <Field
                label="Materials spent"
                hint="What actually went out the door"
                value={values.materialsSpent}
                onChange={(next) => setField('materialsSpent', next)}
              />
              <Field
                label="Extra costs"
                hint="Dump fees, rentals, permits, subs, callbacks"
                value={values.extraCosts}
                onChange={(next) => setField('extraCosts', next)}
              />
              <Field
                label="Target margin %"
                hint="Used to compare expected vs actual"
                value={values.targetMargin}
                onChange={(next) => setField('targetMargin', next)}
                suffix="%"
              />
            </div>

            <div className="labor-card">
              <div className="panel-heading compact">
                <div>
                  <span className="eyebrow">Labor</span>
                  <h3>Track labor your way</h3>
                </div>
                <Hammer className="panel-icon" size={20} />
              </div>

              <div className="toggle-row" role="tablist" aria-label="Labor input mode">
                <button
                  type="button"
                  className={laborMode === 'rate' ? 'toggle-active' : ''}
                  onClick={() => setLaborMode('rate')}
                >
                  Hours x Rate
                </button>
                <button
                  type="button"
                  className={laborMode === 'cost' ? 'toggle-active' : ''}
                  onClick={() => setLaborMode('cost')}
                >
                  Total Labor Cost
                </button>
              </div>

              {laborMode === 'rate' ? (
                <div className="field-grid">
                  <Field
                    label="Labor hours"
                    hint="All crew hours on the job"
                    value={values.laborHours}
                    onChange={(next) => setField('laborHours', next)}
                    marker="hrs"
                  />
                  <Field
                    label="Hourly labor cost"
                    hint="Burdened rate if you have it"
                    value={values.hourlyRate}
                    onChange={(next) => setField('hourlyRate', next)}
                  />
                </div>
              ) : (
                <div className="field-grid">
                  <Field
                    label="Total labor cost"
                    hint="Use this if payroll is already totaled"
                    value={values.laborCost}
                    onChange={(next) => setField('laborCost', next)}
                  />
                </div>
              )}
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 16 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.45, delay: 0.14 }}
            className="results-stack"
          >
            <div className="panel stats-panel">
              <div className="panel-heading">
                <div>
                  <span className="eyebrow">Output</span>
                  <h2>Profit snapshot</h2>
                </div>
                <BadgeDollarSign className="panel-icon" size={22} />
              </div>

              <div className="stat-grid">
                <MetricCard label="Actual Margin" value={formatPercent(metrics.actualMargin)} tone={summaryTone} />
                <MetricCard
                  label="Expected vs Actual Variance"
                  value={`${metrics.variance >= 0 ? '+' : '-'}${formatCurrency(Math.abs(metrics.variance))}`}
                  tone={metrics.variance >= 0 ? 'win' : 'loss'}
                />
                <MetricCard label="Total Job Cost" value={formatCurrency(metrics.totalCost)} tone="neutral" />
                <MetricCard label="Actual Profit" value={formatCurrency(metrics.actualProfit)} tone={summaryTone} />
              </div>
            </div>

            <div className="panel breakdown-panel">
              <div className="panel-heading">
                <div>
                  <span className="eyebrow">Breakdown</span>
                  <h2>Where the money went</h2>
                </div>
                <ReceiptText className="panel-icon" size={22} />
              </div>

              <dl className="breakdown-list">
                <BreakdownRow label="Quoted amount" value={formatCurrency(metrics.revenue)} strong />
                <BreakdownRow label="Materials" value={formatCurrency(metrics.materials)} />
                <BreakdownRow label="Labor" value={formatCurrency(metrics.laborCost)} />
                <BreakdownRow label="Extras" value={formatCurrency(metrics.extras)} />
                <BreakdownRow label="Expected profit at target" value={formatCurrency(metrics.expectedProfit)} />
                <BreakdownRow label="Actual profit" value={formatCurrency(metrics.actualProfit)} strong />
              </dl>
            </div>

            <div className="panel insights-panel">
              <span className="eyebrow">Insights</span>
              <h2>What this job is telling you</h2>
              <ul>
                {metrics.insights.map((insight) => (
                  <li key={insight}>{insight}</li>
                ))}
              </ul>
            </div>
          </motion.div>
        </section>
      </main>
    </div>
  );
}

function Field({
  label,
  hint,
  value,
  onChange,
  marker = '$',
  suffix,
}: {
  label: string;
  hint: string;
  value: string;
  onChange: (value: string) => void;
  marker?: string;
  suffix?: string;
}) {
  return (
    <label className="field">
      <span>{label}</span>
      <small>{hint}</small>
      <div className="input-wrap">
        <input type="number" inputMode="decimal" value={value} onChange={(e) => onChange(e.target.value)} />
        <em>{suffix ?? marker}</em>
      </div>
    </label>
  );
}

function MetricCard({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone: 'win' | 'warning' | 'loss' | 'neutral';
}) {
  return (
    <div className={`metric-card metric-${tone}`}>
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function BreakdownRow({
  label,
  value,
  strong,
}: {
  label: string;
  value: string;
  strong?: boolean;
}) {
  return (
    <div className={`breakdown-row ${strong ? 'breakdown-strong' : ''}`}>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}
