import React, { useState } from 'react';
import { MessageSquare, Phone, Send, Smartphone } from 'lucide-react';

interface OmnichannelSimulatorProps {
  onRefreshData: () => Promise<void>;
}

interface ChatMsg {
  sender: 'user' | 'bot';
  text: string;
}

export const OmnichannelSimulator: React.FC<OmnichannelSimulatorProps> = ({ onRefreshData }) => {
  // WhatsApp State
  const [waSessionId] = useState(() => `wa-${Date.now()}`);
  const [waMessages, setWaMessages] = useState<ChatMsg[]>([
    {
      sender: 'bot',
      text:
        'Welcome to Gauteng Service Delivary Reporting Platform (WhatsApp Desk).\n' +
        'Step 1/9 — Select language:\n' +
        '1. English\n2. isiZulu\n3. Sesotho\n4. Afrikaans\n5. Setswana\n' +
        'Or reply TRACK <REF>.',
    },
  ]);
  const [waInput, setWaInput] = useState('');
  const [waStep, setWaStep] = useState(1);
  const [waBusy, setWaBusy] = useState(false);

  // USSD State
  const [ussdSessionId] = useState(() => `ussd-${Date.now()}`);
  const [ussdScreen, setUssdScreen] = useState(
    'Dial *134*5694# (Illustrative)\nPress "Dial *134*5694#" to open a reverse-billed session.'
  );
  const [ussdInput, setUssdInput] = useState('');
  const [ussdChars, setUssdChars] = useState(0);
  const [ussdActive, setUssdActive] = useState(false);

  // SMS State
  const [smsPhone, setSmsPhone] = useState('+27735550188');
  const [smsBody, setSmsBody] = useState('WATER Burst pipe at 14 Oxford Rd, Rosebank Ward 117');
  const [smsLog, setSmsLog] = useState<{ dir: 'IN' | 'OUT'; text: string }[]>([]);

  const sendWa = async (textToSend: string) => {
    const clean = textToSend.trim();
    if (!clean || waBusy) return;
    setWaBusy(true);
    setWaMessages((prev) => [...prev, { sender: 'user', text: clean }]);
    setWaInput('');

    try {
      const res = await fetch('/api/channels/whatsapp/webhook', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId: waSessionId, text: clean }),
      });
      const json = await res.json();
      setWaMessages((prev) => [...prev, { sender: 'bot', text: json.reply }]);
      setWaStep(json.step ?? 1);
      if (json.createdIncidentRef) {
        await onRefreshData();
      }
    } finally {
      setWaBusy(false);
    }
  };

  const dialUssd = async (dialStart: boolean, inputVal = '') => {
    const res = await fetch('/api/channels/ussd/session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sessionId: ussdSessionId,
        dialStart,
        input: inputVal,
      }),
    });
    const json = await res.json();
    setUssdScreen(json.screenText);
    setUssdChars(json.charCount);
    setUssdActive(!json.sessionEnded);
    setUssdInput('');
    if (json.createdIncidentRef || json.sessionEnded) {
      await onRefreshData();
    }
  };

  const sendSms = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!smsBody.trim()) return;
    setSmsLog((prev) => [...prev, { dir: 'IN', text: `${smsPhone}: ${smsBody}` }]);
    const res = await fetch('/api/channels/sms/inbound', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fromPhone: smsPhone, messageBody: smsBody }),
    });
    const json = await res.json();
    setSmsLog((prev) => [...prev, { dir: 'OUT', text: json.replySms }]);
    if (json.incidentRef) {
      await onRefreshData();
    }
  };

  const waQuickReplies =
    waStep === 1
      ? ['1', '2', 'TRACK JHB-2026-10041']
      : waStep === 2
        ? ['1', '2', '6']
        : waStep === 3
          ? ['1', '2']
          : waStep === 4
            ? ['Water main burst outside clinic']
            : waStep === 5
              ? ['44 4th Ave, Parkhurst']
              : waStep === 6
                ? ['SKIP']
                : waStep === 7
                  ? ['YES', 'RESET']
                  : ['HI'];

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-rose-200 bg-[#FFFDFC] p-6">
        <h2 className="text-xl font-bold text-stone-900">
          Omnichannel Telecommunications Gateway Simulators
        </h2>
        <p className="mt-1 text-xs text-stone-600 max-w-3xl leading-relaxed">
          All three simulators below execute live requests against the Gauteng Service Delivary Reporting Platform incident database. Reports created via WhatsApp, USSD (*134*5694# illustrative), or SMS immediately appear in the Operations Queue and GIS Map. Simulated carrier transport is explicitly distinguished from live MNO WASP credentials.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* 1. WhatsApp Business Chatbot */}
        <section className="rounded-xl border border-rose-200 bg-[#FFFDFC] p-5 flex flex-col">
          <div className="flex items-center justify-between border-b border-rose-100 pb-3">
            <div className="flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-rose-600" />
              <h3 className="text-sm font-bold text-stone-900">WhatsApp Business Chatbot</h3>
            </div>
            <button
              type="button"
              onClick={() => sendWa('HI')}
              className="text-xs font-medium text-rose-700 hover:underline whitespace-nowrap shrink-0"
            >
              Restart Flow
            </button>
          </div>
          <p className="mt-2 text-[11px] text-stone-500">
            Simulated Meta Cloud API Webhook · 10-Step Guided Intake
          </p>

          <div className="mt-3 flex-1 h-80 overflow-y-auto rounded-lg border border-rose-200 bg-[#FDF8F6] p-3 space-y-2.5">
            {waMessages.map((m, idx) => (
              <div
                key={idx}
                className={`max-w-[88%] rounded-lg px-3 py-2 text-xs whitespace-pre-line ${
                  m.sender === 'user'
                    ? 'ml-auto bg-rose-600 text-white'
                    : 'mr-auto bg-white border border-rose-200 text-stone-800'
                }`}
              >
                {m.text}
              </div>
            ))}
          </div>

          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {waQuickReplies.map((qr) => (
              <button
                key={qr}
                type="button"
                onClick={() => sendWa(qr)}
                className="rounded border border-rose-200 bg-[#FFF5F5] px-2.5 py-1 text-[11px] font-medium text-rose-900 hover:bg-rose-100"
              >
                {qr}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendWa(waInput);
            }}
            className="mt-3 flex gap-2"
          >
            <input
              type="text"
              value={waInput}
              onChange={(e) => setWaInput(e.target.value)}
              placeholder="Reply to WhatsApp bot..."
              className="w-full rounded-lg border border-rose-200 bg-white px-3 py-2 text-xs"
            />
            <button
              type="submit"
              disabled={waBusy}
              className="inline-flex items-center justify-center rounded-lg bg-rose-600 px-3 py-2 text-white hover:bg-rose-700"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </section>

        {/* 2. USSD Short-Code Feature Phone Simulator */}
        <section className="rounded-xl border border-rose-200 bg-[#FFFDFC] p-5 flex flex-col">
          <div className="flex items-center justify-between border-b border-rose-100 pb-3">
            <div className="flex items-center gap-2">
              <Smartphone className="w-4 h-4 text-rose-600" />
              <h3 className="text-sm font-bold text-stone-900">USSD Short-Code (*134*5694#)</h3>
            </div>
            <button
              type="button"
              onClick={() => dialUssd(true)}
              className="rounded-lg bg-rose-600 px-3 py-1 text-xs font-medium text-white hover:bg-rose-700 whitespace-nowrap shrink-0"
            >
              Dial *134*5694#
            </button>
          </div>
          <p className="mt-2 text-[11px] text-stone-500">
            Zero-data feature-phone gateway · GSM-7 182-char cap · Reverse-billed model
          </p>

          <div className="mt-3 rounded-lg border-2 border-stone-800 bg-stone-900 p-4 text-rose-200 font-mono text-xs min-h-[190px] flex flex-col justify-between">
            <pre className="whitespace-pre-wrap leading-relaxed">{ussdScreen}</pre>
            <div className="mt-3 pt-2 border-t border-stone-700 flex items-center justify-between text-[10px] text-stone-400">
              <span>{ussdActive ? 'SESSION OPEN (120s TTL)' : 'SESSION IDLE'}</span>
              <span className="tabular-nums">{ussdChars} / 182 chars</span>
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (ussdInput.trim()) void dialUssd(false, ussdInput);
            }}
            className="mt-3 flex gap-2"
          >
            <input
              type="text"
              value={ussdInput}
              onChange={(e) => setUssdInput(e.target.value)}
              disabled={!ussdActive}
              placeholder={ussdActive ? 'Enter option or text (e.g. 1, 117)...' : 'Click Dial *134*5694# first'}
              className="w-full rounded-lg border border-rose-200 bg-white px-3 py-2 text-xs font-mono disabled:bg-rose-50/60"
            />
            <button
              type="submit"
              disabled={!ussdActive}
              className="rounded-lg bg-stone-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-stone-800 disabled:opacity-40 whitespace-nowrap shrink-0"
            >
              Send
            </button>
          </form>

          <div className="mt-3 grid grid-cols-6 gap-1.5">
            {['1', '2', '3', '4', '5', '6'].map((digit) => (
              <button
                key={digit}
                type="button"
                disabled={!ussdActive}
                onClick={() => dialUssd(false, digit)}
                className="rounded border border-rose-200 bg-[#FFF5F5] py-1.5 text-xs font-mono font-semibold text-stone-800 hover:bg-rose-100 disabled:opacity-40"
              >
                {digit}
              </button>
            ))}
          </div>
        </section>

        {/* 3. SMS Keyword Gateway */}
        <section className="rounded-xl border border-rose-200 bg-[#FFFDFC] p-5 flex flex-col">
          <div className="flex items-center justify-between border-b border-rose-100 pb-3">
            <div className="flex items-center gap-2">
              <Phone className="w-4 h-4 text-rose-600" />
              <h3 className="text-sm font-bold text-stone-900">SMS Keyword Gateway</h3>
            </div>
            <span className="font-mono text-[11px] text-stone-500">Short Code: 44694 (Est.)</span>
          </div>
          <p className="mt-2 text-[11px] text-stone-500">
            Keywords: WATER, POWER, POTHOLE, SEWER, WASTE, STATUS &lt;REF&gt;, ESCALATE &lt;REF&gt;
          </p>

          <form onSubmit={sendSms} className="mt-3 space-y-2.5">
            <div>
              <label className="block text-[11px] font-medium text-stone-700 mb-1">Sender MSISDN</label>
              <input
                type="tel"
                value={smsPhone}
                onChange={(e) => setSmsPhone(e.target.value)}
                className="w-full rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-mono"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-stone-700 mb-1">Inbound SMS Payload</label>
              <textarea
                rows={2}
                value={smsBody}
                onChange={(e) => setSmsBody(e.target.value)}
                className="w-full rounded-lg border border-rose-200 bg-white px-3 py-2 text-xs font-mono"
              />
            </div>
            <div className="flex flex-wrap gap-1.5">
              {[
                'WATER Burst pipe 14 Oxford Rd Ward 117',
                'STATUS JHB-2026-10041',
                'ESCALATE JHB-2026-10042',
              ].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setSmsBody(preset)}
                  className="rounded border border-rose-200 bg-[#FFF5F5] px-2 py-1 text-[10px] font-mono text-rose-900 hover:bg-rose-100"
                >
                  {preset.split(' ')[0]}
                </button>
              ))}
            </div>
            <button
              type="submit"
              className="w-full rounded-lg bg-rose-600 py-2 text-xs font-semibold text-white hover:bg-rose-700"
            >
              Simulate Inbound SMS
            </button>
          </form>

          <div className="mt-3 h-44 overflow-y-auto rounded-lg border border-rose-200 bg-[#FDF8F6] p-3 space-y-2 text-xs font-mono">
            {smsLog.length === 0 ? (
              <p className="text-stone-400">Inbound & automated acknowledgement SMS logs appear here.</p>
            ) : (
              smsLog.map((entry, idx) => (
                <div
                  key={idx}
                  className={`rounded p-2 ${
                    entry.dir === 'IN'
                      ? 'bg-white border border-rose-200 text-stone-800'
                      : 'bg-rose-50 border border-rose-200 text-rose-950'
                  }`}
                >
                  <span className="font-bold">{entry.dir === 'IN' ? 'INBOUND: ' : 'AUTO-REPLY: '}</span>
                  {entry.text}
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
