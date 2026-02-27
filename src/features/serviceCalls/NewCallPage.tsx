import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { createEmptyDraft, type ServiceCallDraft } from "./types";
import { getDraft, listDraftsNewestFirst, upsertDraft } from "../../data/serviceCallsRepo";


function uuidV4Fallback() {
  const g = (globalThis.crypto?.getRandomValues
    ? globalThis.crypto.getRandomValues(new Uint8Array(16))
    : Uint8Array.from({ length: 16 }, () => Math.floor(Math.random() * 256)));
  g[6] = (g[6] & 0x0f) | 0x40;
  g[8] = (g[8] & 0x3f) | 0x80;
  const hex = Array.from(g).map((b) => b.toString(16).padStart(2, "0"));
  return `${hex.slice(0, 4).join("")}-${hex.slice(4, 6).join("")}-${hex.slice(6, 8).join("")}-${hex
    .slice(8, 10)
    .join("")}-${hex.slice(10, 16).join("")}`;
}
function ensureRandomUUID() {
  const anyCrypto = globalThis.crypto as any;
  if (!anyCrypto) return;
  if (typeof anyCrypto.randomUUID !== "function") anyCrypto.randomUUID = uuidV4Fallback;
}
ensureRandomUUID();

function nowISO() {
  return new Date().toISOString();
}

async function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = reject;
    r.readAsDataURL(file);
  });
}

type YesNo = "" | "Y" | "N";
type YesNoNA = "" | "Y" | "N" | "N/A";

function YesNoSelect({
  value,
  onChange,
  includeNA = false,
  disabled = false,
}: {
  value: YesNo | YesNoNA;
  onChange: (v: any) => void;
  includeNA?: boolean;
  disabled?: boolean;
}) {
  return (
    <select className="input" value={value} onChange={(e) => onChange(e.target.value)} disabled={disabled}>
      <option value="">—</option>
      <option value="Y">Yes</option>
      <option value="N">No</option>
      {includeNA ? <option value="N/A">N/A</option> : null}
    </select>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label style={{ display: "grid", gap: 6 }}>
      <div style={{ fontWeight: 700 }}>{label}</div>
      {children}
    </label>
  );
}

function QA({ q, a }: { q: string; a: string }) {
  return (
    <div style={{ border: "1px solid rgba(255,255,255,0.10)", borderRadius: 14, padding: 12, display: "grid", gap: 6 }}>
      <div style={{ fontWeight: 800 }}>{q}</div>
      <div style={{ opacity: 0.9, whiteSpace: "pre-wrap" }}>{a || "—"}</div>
    </div>
  );
}

function yn(v: any) {
  if (v === "Y") return "Yes";
  if (v === "N") return "No";
  if (v === "N/A") return "N/A";
  return "";
}

function qtyOptions(max = 10) {
  const arr: number[] = [];
  for (let i = 1; i <= max; i++) arr.push(i);
  return arr;
}

function getStatus(d: ServiceCallDraft): "draft" | "submitted" {
  return ((d as any).status as any) || "draft";
}
function getCreatedBy(d: ServiceCallDraft): string {
  return ((d as any).createdBy as any) || "";
}

type PhotoPhase = "During" | "After";
type PhotoItem = {
  id: string;
  createdAt: string;
  label: string;
  dataUrl: string;
  _phase: PhotoPhase;
};

const USERNAME_KEY = "shields_user_name_v1";

export default function NewCallPage() {
  const nav = useNavigate();
  const { id } = useParams<{ id?: string }>();
  const isEdit = !!id;

  const currentUser = (localStorage.getItem(USERNAME_KEY) || "").trim();

  const [fatal, setFatal] = useState<string>("");

  const [draft, setDraft] = useState<ServiceCallDraft>(() => {
    const d = createEmptyDraft();
    return {
      ...(d as any),
      status: "draft",
      deletedAt: "",
      submittedAt: "",
      createdBy: currentUser,
      during: (d as any).during || {},
      duringPhotos: (d as any).duringPhotos || [],
      afterNotes: (d as any).afterNotes || "",
      afterPhotos: (d as any).afterPhotos || [],
      partsUsed: (d as any).partsUsed || [],
    } as ServiceCallDraft;
  });

  const [ready, setReady] = useState(false);
  const [step, setStep] = useState<"required" | "call">("required");
  const [tab, setTab] = useState<"during" | "after">("during");

  const [terminalHistory, setTerminalHistory] = useState<string[]>([]);


  const [galleryOpen, setGalleryOpen] = useState(false);


  const [viewerOpen, setViewerOpen] = useState(false);
  const [viewerIndex, setViewerIndex] = useState(0);
  const [touchStartX, setTouchStartX] = useState<number | null>(null);


  const [duringLabel, setDuringLabel] = useState("");
  const [duringFile, setDuringFile] = useState<File | null>(null);
  const [duringFileName, setDuringFileName] = useState("");


  const [afterLabel, setAfterLabel] = useState("");
  const [afterFile, setAfterFile] = useState<File | null>(null);
  const [afterFileName, setAfterFileName] = useState("");

  useEffect(() => {
    (async () => {
      try {
        const all = await listDraftsNewestFirst();
        const set = new Set<string>();
        for (const d of all) {
          const t = (d.terminalId || "").trim();
          if (t) set.add(t);
        }
        setTerminalHistory(Array.from(set).slice(0, 50));
      } catch {}
    })();
  }, []);

  useEffect(() => {
    (async () => {
      try {
        ensureRandomUUID();

        if (isEdit && id) {
          const existing = await getDraft(id);
          const next = (existing ?? createEmptyDraft()) as ServiceCallDraft;

          const withMeta = {
            ...(next as any),
            status: (next as any).status || "draft",
            deletedAt: (next as any).deletedAt || "",
            submittedAt: (next as any).submittedAt || "",
            createdBy: (next as any).createdBy || currentUser,
            during: (next as any).during || {},
            duringPhotos: (next as any).duringPhotos || [],
            afterNotes: (next as any).afterNotes || "",
            afterPhotos: (next as any).afterPhotos || [],
            partsUsed: (next as any).partsUsed || [],
          } as ServiceCallDraft;

          setDraft(withMeta);
          setReady(true);

          const ok = !!(withMeta.terminalId || "").trim() && !!(withMeta.bankLocation || "").trim();
          setStep(ok ? "call" : "required");
          return;
        }

        setReady(true);
        setStep("required");
      } catch (e: any) {
        console.error(e);
        setFatal(String(e?.message || e));
        setReady(true);
      }
    })();
  }, [isEdit, id, currentUser]);

  async function save(next: ServiceCallDraft) {
    try {
      await upsertDraft(next);
    } catch {}
  }

  function setAndSave(next: ServiceCallDraft) {
    setDraft(next);
    void save(next);
  }

  function patchLocal(p: Partial<ServiceCallDraft>) {
    const next: ServiceCallDraft = { ...draft, ...p, updatedAt: nowISO() };
    setDraft(next);
  }

  function patchAndSave(p: Partial<ServiceCallDraft>) {
    const next: ServiceCallDraft = { ...draft, ...p, updatedAt: nowISO() };
    setAndSave(next);
  }

  function patchDuring(p: any) {
    const next: ServiceCallDraft = {
      ...(draft as any),
      during: { ...((draft as any).during || {}), ...p },
      updatedAt: nowISO(),
    };
    setAndSave(next);
  }

  function addPhoto(phase: PhotoPhase, photo: { label: string; dataUrl: string }) {
    if (phase === "During") {
      const photos = (((draft as any).duringPhotos || []) as any[]);
      const next: ServiceCallDraft = {
        ...(draft as any),
        duringPhotos: [...photos, { id: crypto.randomUUID(), createdAt: nowISO(), label: photo.label, dataUrl: photo.dataUrl }],
        updatedAt: nowISO(),
      };
      setAndSave(next);
      return;
    }
    const photos = (((draft as any).afterPhotos || []) as any[]);
    const next: ServiceCallDraft = {
      ...(draft as any),
      afterPhotos: [...photos, { id: crypto.randomUUID(), createdAt: nowISO(), label: photo.label, dataUrl: photo.dataUrl }],
      updatedAt: nowISO(),
    };
    setAndSave(next);
  }

  function updatePhoto(phase: PhotoPhase, photoId: string, p: Partial<{ label: string }>) {
    if (phase === "During") {
      const photos = (((draft as any).duringPhotos || []) as any[]);
      const next: ServiceCallDraft = {
        ...(draft as any),
        duringPhotos: photos.map((x: any) => (x.id === photoId ? { ...x, ...p } : x)),
        updatedAt: nowISO(),
      };
      setAndSave(next);
      return;
    }
    const photos = (((draft as any).afterPhotos || []) as any[]);
    const next: ServiceCallDraft = {
      ...(draft as any),
      afterPhotos: photos.map((x: any) => (x.id === photoId ? { ...x, ...p } : x)),
        updatedAt: nowISO(),
    };
    setAndSave(next);
  }

  function deletePhoto(phase: PhotoPhase, photoId: string) {
    if (phase === "During") {
      const photos = (((draft as any).duringPhotos || []) as any[]);
      const next: ServiceCallDraft = {
        ...(draft as any),
        duringPhotos: photos.filter((x: any) => x.id !== photoId),
        updatedAt: nowISO(),
      };
      setAndSave(next);
      return;
    }
    const photos = (((draft as any).afterPhotos || []) as any[]);
    const next: ServiceCallDraft = {
      ...(draft as any),
      afterPhotos: photos.filter((x: any) => x.id !== photoId),
      updatedAt: nowISO(),
    };
    setAndSave(next);
  }

  function addPart() {
    const parts = ((draft as any).partsUsed || []) as any[];
    const next: ServiceCallDraft = {
      ...(draft as any),
      partsUsed: [...parts, { id: crypto.randomUUID(), partName: "", quantityUsed: 1, needsStockReplacement: "" as YesNo, stockQty: 1 }],
      updatedAt: nowISO(),
    };
    setAndSave(next);
  }

  function updatePart(partId: string, p: any) {
    const parts = ((draft as any).partsUsed || []) as any[];
    const next: ServiceCallDraft = {
      ...(draft as any),
      partsUsed: parts.map((x) => (x.id === partId ? { ...x, ...p } : x)),
      updatedAt: nowISO(),
    };
    setAndSave(next);
  }

  function removePart(partId: string) {
    const parts = ((draft as any).partsUsed || []) as any[];
    const next: ServiceCallDraft = {
      ...(draft as any),
      partsUsed: parts.filter((x) => x.id !== partId),
      updatedAt: nowISO(),
    };
    setAndSave(next);
  }

  const requiredOk = useMemo(() => {
    return !!(draft.terminalId || "").trim() && !!(draft.bankLocation || "").trim();
  }, [draft.terminalId, draft.bankLocation]);

  const status = useMemo(() => getStatus(draft), [draft]);
  const isReadOnly = status === "submitted";

  const createdBy = useMemo(() => getCreatedBy(draft), [draft]);
  const canDelete = useMemo(() => (!createdBy ? true : createdBy === currentUser), [createdBy, currentUser]);

  const combinedPhotos: PhotoItem[] = useMemo(() => {
    const during = (((draft as any).duringPhotos || []) as any[]).map((p) => ({ ...p, _phase: "During" as const }));
    const after = (((draft as any).afterPhotos || []) as any[]).map((p) => ({ ...p, _phase: "After" as const }));
    return [...during, ...after].sort((a, b) => String(a.createdAt || "").localeCompare(String(b.createdAt || "")));
  }, [draft]);

  const wesMessage = useMemo(() => {
    const parts = ((draft as any).partsUsed || []) as any[];
    const items = parts
      .filter((p) => p.needsStockReplacement === "Y" && String(p.partName || "").trim())
      .map((p) => `${p.stockQty} ${String(p.partName || "").trim()}`);
    if (items.length === 0) return "";
    return `Hey Wes, When you get a chance, can you pull me ${items.join(", ")}. Id appreciate it. Thank you !`;
  }, [draft]);

  function openViewerAt(index: number) {
    setViewerIndex(index);
    setViewerOpen(true);
  }

  function nextPhoto() {
    if (combinedPhotos.length === 0) return;
    setViewerIndex((i) => (i + 1) % combinedPhotos.length);
  }

  function prevPhoto() {
    if (combinedPhotos.length === 0) return;
    setViewerIndex((i) => (i - 1 + combinedPhotos.length) % combinedPhotos.length);
  }

  async function shareToSave(p: PhotoItem) {


    try {
      const resp = await fetch(p.dataUrl);
      const blob = await resp.blob();
      const safeLabel = (p.label || "photo").replace(/[^a-z0-9_\-]+/gi, "_").slice(0, 40) || "photo";
      const file = new File([blob], `shields_${p._phase.toLowerCase()}_${safeLabel}.jpg`, { type: blob.type || "image/jpeg" });

      const navAny = navigator as any;
      if (navAny?.canShare?.({ files: [file] }) && navAny?.share) {
        await navAny.share({ files: [file], title: "Shields Photo" });
        return;
      }


      window.open(p.dataUrl, "_blank", "noopener");
    } catch {
      window.open(p.dataUrl, "_blank", "noopener");
    }
  }

  if (!ready) {
    return (
      <div className="card">
        <div className="cardBody">Loading…</div>
      </div>
    );
  }

  if (fatal) {
    return (
      <div className="card">
        <div className="cardTitle" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span>Create Call</span>
          <button className="ghostBtn" onClick={() => nav("/service-calls")}>Back</button>
        </div>
        <div className="cardBody" style={{ display: "grid", gap: 10 }}>
          <div style={{ fontWeight: 800 }}>Error</div>
          <div style={{ opacity: 0.8, fontSize: 13 }}>{fatal}</div>
        </div>
      </div>
    );
  }

  const activePhoto = combinedPhotos[viewerIndex];


  const Viewer = viewerOpen && activePhoto ? (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.82)",
        zIndex: 1000,
        display: "grid",
        gridTemplateRows: "auto 1fr auto",
        padding: 12,
      }}
      onClick={() => setViewerOpen(false)}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
        <div style={{ color: "white", fontWeight: 800 }}>
          {activePhoto.label || "(No label)"} • {activePhoto._phase}
        </div>
        <button
          className="ghostBtn"
          style={{ background: "rgba(255,255,255,0.12)", color: "white" }}
          onClick={(e) => {
            e.stopPropagation();
            setViewerOpen(false);
          }}
        >
          Close
        </button>
      </div>

      <div
        style={{ display: "grid", placeItems: "center" }}
        onClick={(e) => e.stopPropagation()}
        onTouchStart={(e) => setTouchStartX(e.touches[0]?.clientX ?? null)}
        onTouchEnd={(e) => {
          const endX = e.changedTouches[0]?.clientX ?? null;
          if (touchStartX == null || endX == null) return;
          const dx = endX - touchStartX;
          if (Math.abs(dx) < 40) return;
          if (dx < 0) nextPhoto();
          else prevPhoto();
          setTouchStartX(null);
        }}
      >
        <img
          src={activePhoto.dataUrl}
          alt={activePhoto.label}
          style={{ width: "100%", maxWidth: 900, maxHeight: "72vh", objectFit: "contain", borderRadius: 12 }}
        />
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }} onClick={(e) => e.stopPropagation()}>
        <button className="ghostBtn" style={{ background: "rgba(255,255,255,0.12)", color: "white", width: "fit-content" }} onClick={prevPhoto}>
          ◀ Prev
        </button>

        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
          <button
            className="ghostBtn"
            style={{ background: "rgba(255,255,255,0.12)", color: "white", width: "fit-content" }}
            onClick={() => shareToSave(activePhoto)}
          >
            Open \(then Save Image\)
          </button>

          <button
            className="ghostBtn"
            style={{ background: "rgba(255,255,255,0.12)", color: "white", width: "fit-content" }}
            onClick={() => window.open(activePhoto.dataUrl, "_blank", "noopener")}
          >
            Open
          </button>
        </div>

        <button className="ghostBtn" style={{ background: "rgba(255,255,255,0.12)", color: "white", width: "fit-content" }} onClick={nextPhoto}>
          Next ▶
        </button>
      </div>
    </div>
  ) : null;


  if (step === "call" && isReadOnly) {
    const d: any = draft as any;
    const during: any = d.during || {};
    const parts: any[] = d.partsUsed || [];

    return (
      <div className="card">
        <div className="cardTitle" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
          <span>Submitted Call</span>
          <button className="ghostBtn" onClick={() => nav("/service-calls")}>Back</button>
        </div>

        <div className="cardBody" style={{ display: "grid", gap: 14 }}>
          {Viewer}

          <div style={{ display: "grid", gap: 10 }}>
            <div style={{ fontWeight: 900 }}>Call Summary</div>
            <QA q="Terminal ID" a={String(draft.terminalId || "").trim()} />
            <QA q="Bank / Location" a={String(draft.bankLocation || "").trim()} />
          </div>

          <div style={{ border: "1px solid rgba(255,255,255,0.10)", borderRadius: 14, padding: 12, display: "grid", gap: 10 }}>
            <div style={{ fontWeight: 900 }}>Gallery ({combinedPhotos.length})</div>
            {combinedPhotos.length === 0 ? (
              <div style={{ fontSize: 12, opacity: 0.7 }}>No photos.</div>
            ) : (
              <div style={{ display: "grid", gap: 10 }}>
                {combinedPhotos.map((p, idx) => (
                  <button
                    key={p._phase + ":" + p.id}
                    className="ghostBtn"
                    style={{ textAlign: "left", padding: 0, border: "none", width: "100%" }}
                    onClick={() => openViewerAt(idx)}
                  >
                    <div style={{ display: "flex", gap: 10, alignItems: "center", border: "1px solid rgba(255,255,255,0.10)", borderRadius: 14, padding: 10 }}>
                      <img src={p.dataUrl} alt={p.label} style={{ width: 92, height: 72, objectFit: "cover", borderRadius: 12 }} />
                      <div style={{ display: "grid", gap: 4 }}>
                        <div style={{ fontWeight: 900 }}>{p.label || "(No label)"}</div>
                        <div style={{ fontSize: 12, opacity: 0.75 }}>{p._phase}</div>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div style={{ display: "grid", gap: 10 }}>
            <div style={{ fontWeight: 900 }}>During Call</div>

            <QA q="Reported Issue" a={String(during.reportedIssue || "")} />
            <QA q="Error Codes Observed" a={String(during.errorCodesObserved || "")} />

            <QA q="ATM Powered On?" a={yn(during.atmPoweredOn) || "—"} />
            <QA q="Breakers / Fuses OK?" a={yn(during.breakersFusesOk) || "—"} />
            <QA q="UPS Functioning Properly?" a={yn(during.upsFunctioningProperly) || "—"} />
            <QA q="Internal Power Connections Secure?" a={yn(during.internalPowerConnectionsSecure) || "—"} />
            <QA q="Visible Cable Damage?" a={yn(during.visibleCableDamage) || "—"} />

            <QA q="Modem/Router Powered?" a={yn(during.modemRouterPowered) || "—"} />
            <QA q="Link/Activity Lights Active?" a={yn(during.linkActivityLightsActive) || "—"} />
            <QA q="Network Connection Active?" a={yn(during.networkConnectionActive) || "—"} />
            <QA q="Router/Modem Reset Performed?" a={yn(during.routerModemResetPerformed) || "—"} />
            <QA q="Internet Service Confirmed?" a={yn(during.internetServiceConfirmed) || "—"} />
            <QA q="IP Configuration Verified?" a={yn(during.ipConfigurationVerified) || "—"} />

            <QA q="Cassettes Seated Properly?" a={yn(during.cassettesSeatedProperly) || "—"} />
            <QA q="Cash Loaded Correctly?" a={yn(during.cashLoadedCorrectly) || "—"} />
            <QA q="Bill Jam Present?" a={yn(during.billJamPresent) || "—"} />
            <QA q="Reject Bin Overflow?" a={yn(during.rejectBinOverflow) || "—"} />
            <QA q="Sensors Clean?" a={yn(during.sensorsClean) || "—"} />
            <QA q="Pick / Feed Failure Observed" a={String(during.pickFeedFailureObserved || "")} />

            <QA q="Monitor Powered?" a={yn(during.monitorPowered) || "—"} />
            <QA q="Touchscreen Responding?" a={yn(during.touchscreenResponding) || "—"} />
            <QA q="OS/Application Errors" a={String(during.osApplicationErrors || "")} />
            <QA q="Reboot Performed?" a={yn(during.rebootPerformed) || "—"} />
            <QA q="Issue Resolved After Reboot?" a={yn(during.issueResolvedAfterReboot) || "—"} />

            <QA q="Paper Installed Correctly?" a={yn(during.paperInstalledCorrectly) || "—"} />
            <QA q="Paper Roll Direction Correct?" a={yn(during.paperRollDirectionCorrect) || "—"} />
            <QA q="Printer Cable Secure?" a={yn(during.printerCableSecure) || "—"} />
            <QA q="Test Print Successful?" a={yn(during.testPrintSuccessful) || "—"} />
            <QA q="Thermal Head Clean?" a={yn(during.thermalHeadClean) || "—"} />

            <QA q="Test Card Read Successfully?" a={yn(during.testCardReadSuccessfully) || "—"} />
            <QA q="Obstruction/Debris Present?" a={yn(during.obstructionDebrisPresent) || "—"} />
            <QA q="Shutter Operating Properly?" a={yn(during.shutterOperatingProperly) || "—"} />
            <QA q="Anti-Skimming Interference?" a={yn(during.antiSkimmingInterference) || "—"} />
            <QA q="Reader Motor Functioning?" a={yn(during.readerMotorFunctioning) || "—"} />
          </div>

          <div style={{ display: "grid", gap: 10 }}>
            <div style={{ fontWeight: 900 }}>After Call</div>
            <QA q="Notes from call" a={String(d.afterNotes || "")} />
          </div>

          <div style={{ display: "grid", gap: 10 }}>
            <div style={{ fontWeight: 900 }}>Parts Used</div>
            {parts.length === 0 ? (
              <div style={{ fontSize: 12, opacity: 0.7 }}>No parts recorded.</div>
            ) : (
              parts.map((p, i) => (
                <div key={p.id || i} style={{ border: "1px solid rgba(255,255,255,0.10)", borderRadius: 14, padding: 12, display: "grid", gap: 6 }}>
                  <div style={{ fontWeight: 900 }}>{String(p.partName || "Part")}</div>
                  <div style={{ opacity: 0.9 }}>Qty used: {Number(p.quantityUsed || 1)}</div>
                  <div style={{ opacity: 0.9 }}>Stock replacement needed: {yn(p.needsStockReplacement) || "—"}</div>
                  {p.needsStockReplacement === "Y" ? (
                    <div style={{ opacity: 0.9 }}>Qty to pull: {Number(p.stockQty || 1)}</div>
                  ) : null}
                </div>
              ))
            )}
          </div>

          <button
            className="ghostBtn"
            disabled={!canDelete}
            onClick={async () => {
              if (!canDelete) return;
              const next: ServiceCallDraft = { ...(draft as any), status: "draft", updatedAt: nowISO() };
              setDraft(next);
              await save(next);
              nav("/service-calls");
            }}
          >
            Delete (moves to Drafts)
          </button>

          {!canDelete ? (
            <div style={{ fontSize: 12, opacity: 0.7 }}>Only the user who created this call can delete it.</div>
          ) : null}
        </div>
      </div>
    );
  }


  return (
    <div className="card">
      <div className="cardTitle" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
        <span>{isEdit ? "View Call" : "Create Call"}</span>
        <button className="ghostBtn" onClick={() => nav("/service-calls")}>Back</button>
      </div>

      <div className="cardBody" style={{ display: "grid", gap: 14 }}>
        {Viewer}

        {step === "required" ? (
          <div style={{ display: "grid", gap: 12 }}>
            <div style={{ fontWeight: 800 }}>Required</div>

            <Field label="Terminal ID (required)">
              <>
                <input
                  className="input"
                  list="terminal-history"
                  value={draft.terminalId || ""}
                  onChange={(e) => patchLocal({ terminalId: e.target.value })}
                  placeholder="Start typing…"
                  autoCapitalize="characters"
                  autoCorrect="off"
                />
                <datalist id="terminal-history">
                  {terminalHistory.map((t) => <option key={t} value={t} />)}
                </datalist>
              </>
            </Field>

            <Field label="Bank / Location (required)">
              <input
                className="input"
                value={draft.bankLocation || ""}
                onChange={(e) => patchLocal({ bankLocation: e.target.value })}
                placeholder='e.g., "TD Bank - Main St"'
                autoCapitalize="words"
                autoCorrect="off"
              />
            </Field>

            <button
              className="primaryBtn"
              disabled={!requiredOk}
              onClick={async () => {
                if (!requiredOk) return;
                const next: ServiceCallDraft = {
                  ...(draft as any),
                  status: "draft",
                  deletedAt: "",
                  submittedAt: "",
                  createdBy: createdBy || currentUser,
                  updatedAt: nowISO(),
                };
                setDraft(next);
                await save(next);
                setStep("call");
              }}
            >
              Continue
            </button>

            <div style={{ fontSize: 12, opacity: 0.75 }}>Draft saves after you hit Continue.</div>
          </div>
        ) : null}

        {step === "call" ? (
          <div style={{ display: "grid", gap: 12 }}>
            <div style={{ border: "1px solid rgba(255,255,255,0.10)", borderRadius: 14, padding: 12, display: "grid", gap: 10 }}>
              <div style={{ fontWeight: 800 }}>Call Summary</div>

              <div style={{ opacity: 0.9 }}><b>Terminal:</b> {(draft.terminalId || "").trim() || "—"}</div>
              <div style={{ opacity: 0.9 }}><b>Bank/Location:</b> {(draft.bankLocation || "").trim() || "—"}</div>

              <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
                <button className="ghostBtn" onClick={() => setGalleryOpen((v) => !v)} style={{ width: "fit-content" }}>
                  {galleryOpen ? "Hide Gallery" : `Gallery (${combinedPhotos.length})`}
                </button>

                <button className="ghostBtn" onClick={() => setStep("required")} style={{ width: "fit-content" }}>
                  Edit required info
                </button>
              </div>

              {galleryOpen ? (
                combinedPhotos.length === 0 ? (
                  <div style={{ fontSize: 12, opacity: 0.7 }}>No photos yet.</div>
                ) : (
                  <div style={{ display: "grid", gap: 10 }}>
                    {combinedPhotos.map((p, idx) => (
                      <div
                        key={p._phase + ":" + p.id}
                        style={{ border: "1px solid rgba(255,255,255,0.10)", borderRadius: 14, padding: 10, display: "grid", gap: 10 }}
                      >
                        <button
                          className="ghostBtn"
                          style={{ textAlign: "left", padding: 0, border: "none", width: "100%" }}
                          onClick={() => openViewerAt(idx)}
                        >
                          <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                            <img src={p.dataUrl} alt={p.label} style={{ width: 92, height: 72, objectFit: "cover", borderRadius: 12 }} />
                            <div style={{ display: "grid", gap: 4 }}>
                              <div style={{ fontWeight: 900 }}>{p.label || "(No label)"}</div>
                              <div style={{ fontSize: 12, opacity: 0.75 }}>{p._phase}</div>
                            </div>
                          </div>
                        </button>

                        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                          <button className="ghostBtn" onClick={() => shareToSave(p)} style={{ width: "fit-content" }}>
                            Open \(then Save Image\)
                          </button>
                          <button className="ghostBtn" onClick={() => window.open(p.dataUrl, "_blank", "noopener")} style={{ width: "fit-content" }}>
                            Open
                          </button>
                        </div>

                        <Field label="Edit label">
                          <input className="input" value={p.label || ""} onChange={(e) => updatePhoto(p._phase, p.id, { label: e.target.value })} />
                        </Field>

                        <button className="ghostBtn" onClick={() => deletePhoto(p._phase, p.id)}>
                          Delete Photo
                        </button>
                      </div>
                    ))}
                  </div>
                )
              ) : null}
            </div>

            <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
              <button className={`tabBtn ${tab === "during" ? "active" : ""}`} onClick={() => setTab("during")}>During Call</button>
              <button className={`tabBtn ${tab === "after" ? "active" : ""}`} onClick={() => setTab("after")}>After Call</button>
              <div style={{ marginLeft: "auto", fontSize: 12, opacity: 0.7 }}>Draft • Saved offline</div>
            </div>

            <div className="divider" />

            {tab === "during" ? (
              <div style={{ display: "grid", gap: 12 }}>{null}<div style={{ border: "1px solid rgba(255,255,255,0.10)", borderRadius: 14, padding: 12, display: "grid", gap: 10 }}>
                  <div style={{ fontWeight: 900 }}>Photos</div>

                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const f = e.target.files?.[0] || null;
                      setDuringFile(f);
                      setDuringFileName(f?.name || "");
                    }}
                  />

                  {duringFileName ? (
                    <div style={{ fontSize: 12, opacity: 0.85 }}>File: {duringFileName}</div>
                  ) : (
                    <div style={{ fontSize: 12, opacity: 0.7 }}>Choose a file, then submit it into the Gallery.</div>
                  )}

                  <Field label="Photo label">
                    <input className="input" value={duringLabel} onChange={(e) => setDuringLabel(e.target.value)} placeholder="e.g., Error screen, Router lights" />
                  </Field>

                  <button
                    className="primaryBtn"
                    disabled={!duringFile}
                    onClick={async () => {
                      if (!duringFile) return;
                      const dataUrl = await fileToDataUrl(duringFile);
                      addPhoto("During", { label: duringLabel.trim(), dataUrl });
                      setDuringFile(null);
                      setDuringFileName("");
                      setDuringLabel("");
                      setGalleryOpen(true);
                    }}
                  >
                    Submit Photo
                  </button>
                </div>{null}<details open style={{ border: "1px solid rgba(255,255,255,0.10)", borderRadius: 14, padding: 12 }}>
                  <summary style={{ fontWeight: 900, cursor: "pointer" }}>Initial Assessment</summary>
                  <div style={{ height: 12 }} />
                  <div style={{ display: "grid", gap: 12 }}>
                    <Field label="Reported Issue:">
                      <input className="input" value={String(((draft as any).during?.reportedIssue) || "")} onChange={(e) => patchDuring({ reportedIssue: e.target.value })} />
                    </Field>
                    <Field label="Error Codes Observed">
                      <input className="input" value={String(((draft as any).during?.errorCodesObserved) || "")} onChange={(e) => patchDuring({ errorCodesObserved: e.target.value })} />
                    </Field>
                  </div>
                </details>

                <details style={{ border: "1px solid rgba(255,255,255,0.10)", borderRadius: 14, padding: 12 }}>
                  <summary style={{ fontWeight: 900, cursor: "pointer" }}>Power Check</summary>
                  <div style={{ height: 12 }} />
                  <div style={{ display: "grid", gap: 12 }}>
                    <Field label="ATM Powered On?">
                      <YesNoSelect value={(((draft as any).during?.atmPoweredOn) || "") as YesNo} onChange={(v: YesNo) => patchDuring({ atmPoweredOn: v })} />
                    </Field>
                    <Field label="Breakers / Fuses OK?">
                      <YesNoSelect value={(((draft as any).during?.breakersFusesOk) || "") as YesNo} onChange={(v: YesNo) => patchDuring({ breakersFusesOk: v })} />
                    </Field>
                    <Field label="UPS Functioning Properly?">
                      <YesNoSelect value={(((draft as any).during?.upsFunctioningProperly) || "") as YesNo} onChange={(v: YesNo) => patchDuring({ upsFunctioningProperly: v })} />
                    </Field>
                    <Field label="Internal Power Connections Secure?">
                      <YesNoSelect value={(((draft as any).during?.internalPowerConnectionsSecure) || "") as YesNo} onChange={(v: YesNo) => patchDuring({ internalPowerConnectionsSecure: v })} />
                    </Field>
                    <Field label="Visible Cable Damage?">
                      <YesNoSelect value={(((draft as any).during?.visibleCableDamage) || "") as YesNo} onChange={(v: YesNo) => patchDuring({ visibleCableDamage: v })} />
                    </Field>
                  </div>
                </details>

                <details style={{ border: "1px solid rgba(255,255,255,0.10)", borderRadius: 14, padding: 12 }}>
                  <summary style={{ fontWeight: 900, cursor: "pointer" }}>Communication Check</summary>
                  <div style={{ height: 12 }} />
                  <div style={{ display: "grid", gap: 12 }}>
                    <Field label="Modem/Router Powered?">
                      <YesNoSelect value={(((draft as any).during?.modemRouterPowered) || "") as YesNo} onChange={(v: YesNo) => patchDuring({ modemRouterPowered: v })} />
                    </Field>
                    <Field label="Link/Activity Lights Active?">
                      <YesNoSelect value={(((draft as any).during?.linkActivityLightsActive) || "") as YesNo} onChange={(v: YesNo) => patchDuring({ linkActivityLightsActive: v })} />
                    </Field>
                    <Field label="Network Connection Active?">
                      <YesNoSelect value={(((draft as any).during?.networkConnectionActive) || "") as YesNo} onChange={(v: YesNo) => patchDuring({ networkConnectionActive: v })} />
                    </Field>
                    <Field label="Router/Modem Reset Performed?">
                      <YesNoSelect value={(((draft as any).during?.routerModemResetPerformed) || "") as YesNo} onChange={(v: YesNo) => patchDuring({ routerModemResetPerformed: v })} />
                    </Field>
                    <Field label="Internet Service Confirmed?">
                      <YesNoSelect value={(((draft as any).during?.internetServiceConfirmed) || "") as YesNo} onChange={(v: YesNo) => patchDuring({ internetServiceConfirmed: v })} />
                    </Field>
                    <Field label="IP Configuration Verified? (Yes / No / N/A)">
                      <YesNoSelect includeNA value={(((draft as any).during?.ipConfigurationVerified) || "") as YesNoNA} onChange={(v: YesNoNA) => patchDuring({ ipConfigurationVerified: v })} />
                    </Field>
                  </div>
                </details>

                <details style={{ border: "1px solid rgba(255,255,255,0.10)", borderRadius: 14, padding: 12 }}>
                  <summary style={{ fontWeight: 900, cursor: "pointer" }}>Cash Dispenser Check</summary>
                  <div style={{ height: 12 }} />
                  <div style={{ display: "grid", gap: 12 }}>
                    <Field label="Cassettes Seated Properly?">
                      <YesNoSelect value={(((draft as any).during?.cassettesSeatedProperly) || "") as YesNo} onChange={(v: YesNo) => patchDuring({ cassettesSeatedProperly: v })} />
                    </Field>
                    <Field label="Cash Loaded Correctly?">
                      <YesNoSelect value={(((draft as any).during?.cashLoadedCorrectly) || "") as YesNo} onChange={(v: YesNo) => patchDuring({ cashLoadedCorrectly: v })} />
                    </Field>
                    <Field label="Bill Jam Present?">
                      <YesNoSelect value={(((draft as any).during?.billJamPresent) || "") as YesNo} onChange={(v: YesNo) => patchDuring({ billJamPresent: v })} />
                    </Field>
                    <Field label="Reject Bin Overflow?">
                      <YesNoSelect value={(((draft as any).during?.rejectBinOverflow) || "") as YesNo} onChange={(v: YesNo) => patchDuring({ rejectBinOverflow: v })} />
                    </Field>
                    <Field label="Sensors Clean?">
                      <YesNoSelect value={(((draft as any).during?.sensorsClean) || "") as YesNo} onChange={(v: YesNo) => patchDuring({ sensorsClean: v })} />
                    </Field>
                    <Field label="Pick / Feed Failure Observed">
                      <input className="input" value={String(((draft as any).during?.pickFeedFailureObserved) || "")} onChange={(e) => patchDuring({ pickFeedFailureObserved: e.target.value })} />
                    </Field>
                  </div>
                </details>

                <details style={{ border: "1px solid rgba(255,255,255,0.10)", borderRadius: 14, padding: 12 }}>
                  <summary style={{ fontWeight: 900, cursor: "pointer" }}>Screen / System Check</summary>
                  <div style={{ height: 12 }} />
                  <div style={{ display: "grid", gap: 12 }}>
                    <Field label="Monitor Powered?">
                      <YesNoSelect value={(((draft as any).during?.monitorPowered) || "") as YesNo} onChange={(v: YesNo) => patchDuring({ monitorPowered: v })} />
                    </Field>
                    <Field label="Touchscreen Responding?">
                      <YesNoSelect value={(((draft as any).during?.touchscreenResponding) || "") as YesNo} onChange={(v: YesNo) => patchDuring({ touchscreenResponding: v })} />
                    </Field>
                    <Field label="OS/Application Errors">
                      <input className="input" value={String(((draft as any).during?.osApplicationErrors) || "")} onChange={(e) => patchDuring({ osApplicationErrors: e.target.value })} />
                    </Field>
                    <Field label="Reboot Performed?">
                      <YesNoSelect value={(((draft as any).during?.rebootPerformed) || "") as YesNo} onChange={(v: YesNo) => patchDuring({ rebootPerformed: v })} />
                    </Field>
                    <Field label="Issue Resolved After Reboot?">
                      <YesNoSelect value={(((draft as any).during?.issueResolvedAfterReboot) || "") as YesNo} onChange={(v: YesNo) => patchDuring({ issueResolvedAfterReboot: v })} />
                    </Field>
                  </div>
                </details>

                <details style={{ border: "1px solid rgba(255,255,255,0.10)", borderRadius: 14, padding: 12 }}>
                  <summary style={{ fontWeight: 900, cursor: "pointer" }}>Receipt Printer Check</summary>
                  <div style={{ height: 12 }} />
                  <div style={{ display: "grid", gap: 12 }}>
                    <Field label="Paper Installed Correctly?">
                      <YesNoSelect value={(((draft as any).during?.paperInstalledCorrectly) || "") as YesNo} onChange={(v: YesNo) => patchDuring({ paperInstalledCorrectly: v })} />
                    </Field>
                    <Field label="Paper Roll Direction Correct?">
                      <YesNoSelect value={(((draft as any).during?.paperRollDirectionCorrect) || "") as YesNo} onChange={(v: YesNo) => patchDuring({ paperRollDirectionCorrect: v })} />
                    </Field>
                    <Field label="Printer Cable Secure?">
                      <YesNoSelect value={(((draft as any).during?.printerCableSecure) || "") as YesNo} onChange={(v: YesNo) => patchDuring({ printerCableSecure: v })} />
                    </Field>
                    <Field label="Test Print Successful?">
                      <YesNoSelect value={(((draft as any).during?.testPrintSuccessful) || "") as YesNo} onChange={(v: YesNo) => patchDuring({ testPrintSuccessful: v })} />
                    </Field>
                    <Field label="Thermal Head Clean?">
                      <YesNoSelect value={(((draft as any).during?.thermalHeadClean) || "") as YesNo} onChange={(v: YesNo) => patchDuring({ thermalHeadClean: v })} />
                    </Field>
                  </div>
                </details>

                <details style={{ border: "1px solid rgba(255,255,255,0.10)", borderRadius: 14, padding: 12 }}>
                  <summary style={{ fontWeight: 900, cursor: "pointer" }}>Card Reader Check</summary>
                  <div style={{ height: 12 }} />
                  <div style={{ display: "grid", gap: 12 }}>
                    <Field label="Test Card Read Successfully?">
                      <YesNoSelect value={(((draft as any).during?.testCardReadSuccessfully) || "") as YesNo} onChange={(v: YesNo) => patchDuring({ testCardReadSuccessfully: v })} />
                    </Field>
                    <Field label="Obstruction/Debris Present?">
                      <YesNoSelect value={(((draft as any).during?.obstructionDebrisPresent) || "") as YesNo} onChange={(v: YesNo) => patchDuring({ obstructionDebrisPresent: v })} />
                    </Field>
                    <Field label="Shutter Operating Properly?">
                      <YesNoSelect value={(((draft as any).during?.shutterOperatingProperly) || "") as YesNo} onChange={(v: YesNo) => patchDuring({ shutterOperatingProperly: v })} />
                    </Field>
                    <Field label="Anti-Skimming Interference?">
                      <YesNoSelect value={(((draft as any).during?.antiSkimmingInterference) || "") as YesNo} onChange={(v: YesNo) => patchDuring({ antiSkimmingInterference: v })} />
                    </Field>
                    <Field label="Reader Motor Functioning? (Yes / No / N/A)">
                      <YesNoSelect includeNA value={(((draft as any).during?.readerMotorFunctioning) || "") as YesNoNA} onChange={(v: YesNoNA) => patchDuring({ readerMotorFunctioning: v })} />
                    </Field>
                  </div>
                </details>
              </div>
            ) : null}

            {tab === "after" ? (
              <div style={{ display: "grid", gap: 12 }}>
                <div style={{ border: "1px solid rgba(255,255,255,0.10)", borderRadius: 14, padding: 12, display: "grid", gap: 10 }}>
                  <div style={{ fontWeight: 900 }}>After Call</div>

                  <Field label="Notes from call">
                    <textarea className="input" value={String(((draft as any).afterNotes) || "")} onChange={(e) => patchAndSave({ ...(draft as any), afterNotes: e.target.value } as any)} rows={6} />
                  </Field>

                  <button className="primaryBtn" onClick={async () => navigator.clipboard.writeText(String(((draft as any).afterNotes) || ""))}>
                    Copy Notes
                  </button>
                </div>

                <div style={{ border: "1px solid rgba(255,255,255,0.10)", borderRadius: 14, padding: 12, display: "grid", gap: 10 }}>
                  <div style={{ fontWeight: 900 }}>Photos</div>

                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const f = e.target.files?.[0] || null;
                      setAfterFile(f);
                      setAfterFileName(f?.name || "");
                    }}
                  />

                  {afterFileName ? (
                    <div style={{ fontSize: 12, opacity: 0.85 }}>File: {afterFileName}</div>
                  ) : (
                    <div style={{ fontSize: 12, opacity: 0.7 }}>Choose a file, then submit it into the Gallery.</div>
                  )}

                  <Field label="Photo label">
                    <input className="input" value={afterLabel} onChange={(e) => setAfterLabel(e.target.value)} placeholder="Label the photo" />
                  </Field>

                  <button
                    className="primaryBtn"
                    disabled={!afterFile}
                    onClick={async () => {
                      if (!afterFile) return;
                      const dataUrl = await fileToDataUrl(afterFile);
                      addPhoto("After", { label: afterLabel.trim(), dataUrl });
                      setAfterFile(null);
                      setAfterFileName("");
                      setAfterLabel("");
                      setGalleryOpen(true);
                    }}
                  >
                    Submit Photo
                  </button>
                </div>

                <div style={{ border: "1px solid rgba(255,255,255,0.10)", borderRadius: 14, padding: 12, display: "grid", gap: 10 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
                    <div style={{ fontWeight: 900 }}>Used parts</div>
                    <button className="primaryBtn" onClick={addPart}>+ Add Part</button>
                  </div>

                  {(((draft as any).partsUsed || []) as any[]).length === 0 ? (
                    <div style={{ fontSize: 12, opacity: 0.7 }}>No parts added.</div>
                  ) : (
                    <div style={{ display: "grid", gap: 10 }}>
                      {(((draft as any).partsUsed || []) as any[]).map((p: any) => (
                        <div key={p.id} style={{ border: "1px solid rgba(255,255,255,0.10)", borderRadius: 14, padding: 10, display: "grid", gap: 10 }}>
                          <Field label="Part">
                            <input className="input" value={String(p.partName || "")} onChange={(e) => updatePart(p.id, { partName: e.target.value })} placeholder="Type part name for now" />
                          </Field>

                          <Field label="How many used?">
                            <select className="input" value={Number(p.quantityUsed || 1)} onChange={(e) => updatePart(p.id, { quantityUsed: Number(e.target.value) })}>
                              {qtyOptions(10).map((n) => <option key={n} value={n}>{n}</option>)}
                            </select>
                          </Field>

                          <Field label="Do you need a replacement for stock?">
                            <YesNoSelect value={(p.needsStockReplacement || "") as YesNo} onChange={(v: YesNo) => updatePart(p.id, { needsStockReplacement: v })} />
                          </Field>

                          {p.needsStockReplacement === "Y" ? (
                            <Field label="How many to pull?">
                              <select className="input" value={Number(p.stockQty || 1)} onChange={(e) => updatePart(p.id, { stockQty: Number(e.target.value) })}>
                                {qtyOptions(10).map((n) => <option key={n} value={n}>{n}</option>)}
                              </select>
                            </Field>
                          ) : null}

                          <button className="ghostBtn" onClick={() => removePart(p.id)}>Remove Part</button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div style={{ border: "1px solid rgba(255,255,255,0.10)", borderRadius: 14, padding: 12, display: "grid", gap: 10 }}>
                  <div style={{ fontWeight: 900 }}>Parts Request (Copy)</div>

                  {wesMessage ? (
                    <>
                      <textarea className="input" value={wesMessage} readOnly rows={4} />
                      <button className="primaryBtn" onClick={async () => navigator.clipboard.writeText(wesMessage)}>Copy Message</button>
                    </>
                  ) : (
                    <div style={{ fontSize: 12, opacity: 0.7 }}>
                      Turn “Do you need a replacement for stock?” to <b>Yes</b> on at least one part to generate the message.
                    </div>
                  )}
                </div>
              </div>
            ) : null}

            <div style={{ display: "grid", gap: 10 }}>
              <button
                className="primaryBtn"
                onClick={async () => {
                  const next: ServiceCallDraft = {
                    ...(draft as any),
                    status: "submitted",
                    submittedAt: nowISO(),
                    createdBy: createdBy || currentUser,
                    updatedAt: nowISO(),
                  };
                  setDraft(next);
                  await save(next);
                  nav("/service-calls");
                }}
              >
                Submit Call
              </button>

              <button
                className="ghostBtn"
                disabled={!canDelete}
                onClick={async () => {
                  if (!canDelete) return;
                  const next: ServiceCallDraft = { ...(draft as any), deletedAt: nowISO(), updatedAt: nowISO() };
                  setDraft(next);
                  await save(next);
                  nav("/service-calls");
                }}
              >
                Delete Draft
              </button>

              {!canDelete ? (
                <div style={{ fontSize: 12, opacity: 0.7 }}>Only the user who created this call can delete it.</div>
              ) : null}

              <button className="ghostBtn" onClick={() => nav("/service-calls")}>Back to Call History</button>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
