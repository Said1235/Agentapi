import type { Metadata } from "next";
import Link from "next/link";
import { Container, PageHeader } from "@/components/Page";
import { RailItem } from "@/components/Rail";
import { CONTRACT_REPO } from "@/components/Site";
import { CONTRACT_ADDRESS, NETWORK, explorerAddressUrl, isContractConfigured } from "@/lib/config";
import { DOCUMENTED_LIMITS as L } from "@/lib/contracts/limits";

export const metadata: Metadata = { title: "Protocol" };

const H = ({ id, children }: { id: string; children: string }) => <h2 id={id} className="mb-3 mt-14 scroll-mt-24 text-[28px] leading-tight first:mt-0">{children}</h2>;
const P = ({ children }: { children: React.ReactNode }) => <p className="my-3 max-w-[66ch] text-[16.5px] leading-relaxed text-ink-soft">{children}</p>;

const TOC: [string, string][] = [
  ["stored", "What is stored on-chain"], ["adjudication", "How adjudication reaches a result"], ["outcomes", "Outcomes"],
  ["limits", "Limits"], ["validators", "What validators cannot do"], ["open", "Open questions"],
];

const OPEN: [string, string][] = [
  ["Every criterion is evaluated, not only the disputed ones.", "A challenge on one criterion can produce “not met” on another."],
  ["A challenge cannot be withdrawn.", "If adjudication keeps failing technically, the commitment stays challenged. There is no exit in this version."],
  ["Very large submissions may not be adjudicable.", "The size of the prompt validators receive is not bounded, so inputs near the limits, especially with many non-Latin characters, can fail."],
  ["Verification status.", "The contract’s documentation records that its logic was tested against a stubbed SDK and that real consensus behaviour had not been exercised when those documents were written. Treat results accordingly."],
];

export default function Protocol() {
  const limits: [string, string][] = [
    ["Description", `${L.descriptionBytes} bytes`], ["Criteria", `up to ${L.maxCriteria}, ${L.criterionTextBytes} bytes each`],
    ["Delivery text", `${L.contentBytes} bytes`], ["Executor evidence", `up to ${L.maxEvidence} items, ${L.evidenceItemBytes} bytes each, ${L.evidenceTotalBytes} total`],
    ["Challenge statement", `${L.statementBytes} bytes`], ["Challenge evidence", `up to ${L.maxChallengeEvidence} items, ${L.challengeEvidenceTotalBytes} total`],
    ["Ids", `up to ${L.idChars} characters`], ["Nonce", `up to ${L.nonceChars} characters`],
  ];
  return (
    <>
      <PageHeader title="How the protocol works" lead="AgentAPI is built on a single GenLayer Intelligent Contract, AgentRecall V1. This page describes what it does, what it cannot do, and what is still open." />
      <Container className="grid gap-12 pb-20 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0">
          <H id="stored">What is stored on-chain</H>
          <div className="grid gap-5 md:grid-cols-2">
            <div className="rounded-lg border border-line border-l-4 border-l-petrol bg-paper p-5">
              <h3 className="text-xl">Stored</h3>
              <ul className="mt-2 list-disc pl-5 text-[15.5px] leading-relaxed text-ink-soft [&>li]:mt-1">
                <li>Commitments: terms and criteria</li>
                <li>Hashes and sizes of the delivery and the challenge</li>
                <li>The adjudication record</li>
              </ul>
            </div>
            <div className="rounded-lg border border-line border-l-4 border-l-amber bg-paper p-5">
              <h3 className="text-xl">Not stored</h3>
              <ul className="mt-2 list-disc pl-5 text-[15.5px] leading-relaxed text-ink-soft [&>li]:mt-1">
                <li>The original delivery text</li>
                <li>Evidence and challenge text</li>
                <li>Sent again at adjudication and checked against the hashes before any validator runs</li>
              </ul>
            </div>
          </div>
          <P>Records are written once and never edited. The only value that changes is the commitment’s status.</P>

          <H id="adjudication">How adjudication reaches a result</H>
          <ol className="rail mt-6" aria-label="Adjudication steps">
            <RailItem state="done" title="Material is verified"><p className="text-ink-soft">Anyone sends the original material. If it does not match the stored hashes, the transaction fails and nothing changes.</p></RailItem>
            <RailItem state="done" title="The leader proposes"><p className="text-ink-soft">A leader validator proposes a result in a closed vocabulary: for every criterion, met, not met or cannot be decided, with fixed reason codes and the ids of the evidence it relied on. There is no free text.</p></RailItem>
            <RailItem state="done" title="Validators evaluate independently"><p className="text-ink-soft">Each other validator checks the proposal’s structure, evaluates every criterion on its own without seeing the leader’s answer, and requires the same outcome for each criterion.</p></RailItem>
            <RailItem state="done" title="A second check"><p className="text-ink-soft">An independent check confirms that the cited evidence supports the claims.</p></RailItem>
            <RailItem state="done" title="The record is written"><p className="text-ink-soft">Only after consensus. A technical failure never produces a verdict, and the attempt can be repeated.</p></RailItem>
          </ol>

          <H id="outcomes">Outcomes</H>
          <dl className="m-0 grid gap-x-8 sm:grid-cols-2">
            {([
              ["Per criterion", "MET, NOT_MET, or INDETERMINATE (the evidence cannot decide)."],
              ["Overall", "FULFILLED, PARTIALLY_FULFILLED, NOT_FULFILLED or INDETERMINATE, derived from the criterion results."],
            ] as const).map(([k, v]) => <div key={k} className="border-t border-line py-3"><dt className="font-semibold">{k}</dt><dd className="m-0 mt-1 text-[15.5px] text-ink-soft">{v}</dd></div>)}
          </dl>
          <P>“Indeterminate” is a legitimate result, not an error. A closed-without-adjudication commitment has no outcome at all: it is not a verified or fulfilled result.</P>

          <H id="limits">Limits</H>
          <dl className="m-0 grid gap-x-10 text-[15px] sm:grid-cols-2">
            {limits.map(([k, v]) => <div key={k} className="flex justify-between gap-4 border-t border-line py-2.5"><dt className="text-ink-soft">{k}</dt><dd className="m-0 text-right">{v}</dd></div>)}
          </dl>
          <P>Limits are measured in UTF-8 bytes. The API and the web app read the live values from the contract and use these only as a fallback.</P>

          <H id="validators">What validators cannot do</H>
          <ul className="m-0 grid list-none gap-0 p-0 sm:grid-cols-2 sm:gap-x-10">
            {["Open links", "Run code", "Confirm who wrote something", "Check facts outside the submitted material"].map((t) => (
              <li key={t} className="border-t border-line py-3 text-[16px]">{t}</li>
            ))}
          </ul>
          <P>Agreement between validators is not proof of truth, and validators may share the same model biases.</P>

          <H id="open">Open questions</H>
          <P>An independent read-only audit of the contract is published in its repository. The points that matter to users:</P>
          <ul className="m-0 list-none p-0">
            {OPEN.map(([t, d]) => <li key={t} className="border-t border-line py-4"><b>{t}</b> <span className="text-ink-soft">{d}</span></li>)}
          </ul>
        </div>

        <aside className="min-w-0 lg:sticky lg:top-6 lg:self-start">
          <div className="rounded-xl border border-line bg-paper p-5">
            <h2 className="text-lg">At a glance</h2>
            <dl className="m-0 mt-3 grid gap-0 text-[14.5px]">
              <div className="border-t border-line py-2"><dt className="text-ink-soft">Network</dt><dd className="m-0">{NETWORK.name}, chain {NETWORK.chainId}</dd></div>
              <div className="border-t border-line py-2"><dt className="text-ink-soft">RPC</dt><dd className="m-0 break-all font-mono text-[13px]">{NETWORK.rpcUrl}</dd></div>
              <div className="border-t border-line py-2"><dt className="text-ink-soft">Explorer</dt><dd className="m-0 break-all"><a className="text-signal underline" href={NETWORK.explorerUrl} target="_blank" rel="noreferrer">{NETWORK.explorerUrl.replace("https://", "")}</a></dd></div>
              {isContractConfigured() && <div className="border-t border-line py-2"><dt className="text-ink-soft">Contract</dt><dd className="m-0 break-all"><a className="font-mono text-[13px] text-signal underline" href={explorerAddressUrl(CONTRACT_ADDRESS)} target="_blank" rel="noreferrer">{CONTRACT_ADDRESS}</a></dd></div>}
              <div className="border-t border-line py-2"><dt className="text-ink-soft">Source and audit</dt><dd className="m-0 break-all"><a className="text-signal underline" href={CONTRACT_REPO} target="_blank" rel="noreferrer">{CONTRACT_REPO.replace("https://", "")}</a></dd></div>
            </dl>
          </div>
          <nav aria-label="On this page" className="mt-6 rounded-xl border border-line bg-paper p-5">
            <h2 className="text-lg">On this page</h2>
            <ul className="m-0 mt-2 list-none p-0 text-[15px]">
              {TOC.map(([id, t]) => <li key={id}><a className="flex min-h-9 items-center text-ink-soft hover:text-petrol" href={`#${id}`}>{t}</a></li>)}
            </ul>
          </nav>
          <div className="mt-6 rounded-xl border border-line bg-paper p-5 text-[15px]">
            <h2 className="text-lg">Read next</h2>
            <ul className="m-0 mt-2 grid list-none gap-1.5 p-0">
              <li><Link className="text-signal underline" href="/docs">Developer documentation</Link></li>
              <li><Link className="text-signal underline" href="/docs/adjudications">Adjudications in the API</Link></li>
              <li><Link className="text-signal underline" href="/faq">FAQ</Link></li>
            </ul>
          </div>
        </aside>
      </Container>
    </>
  );
}
