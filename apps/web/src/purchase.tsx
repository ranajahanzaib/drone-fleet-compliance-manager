import { useState } from "react";
export function Purchase({ model }: { model: string }) {
  const [result, setResult] = useState<string[]>([]);
  return (
    <form
      className="panel"
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const issues: string[] = [];
        if (!f.get("variant"))
          issues.push("Identify the exact hardware variant.");
        if (!f.get("fcc"))
          issues.push("Read the FCC ID from the aircraft label.");
        else
          issues.push(
            "Match the label to the aircraft grant in the FCC database.",
          );
        if (f.has("damage"))
          issues.unshift("Confirmed issue identified: damage reported.");
        else
          issues.push("Inspect aircraft, batteries and maintenance history.");
        if (!f.has("documents")) issues.push("Request seller documents.");
        issues.push(
          "Additional verification required. Confirm Remote ID and applicable restrictions separately.",
        );
        setResult(issues);
      }}
    >
      <h2>Used aircraft evaluation</h2>
      <label>
        Model <input name="model" defaultValue={model} required />
      </label>
      <label>
        Hardware variant <input name="variant" />
      </label>
      <label>
        Physical label FCC ID <input name="fcc" />
      </label>
      <label>
        Asking price ($) <input name="price" type="number" min="0" />
      </label>
      <label>
        Battery count <input name="batteries" type="number" min="0" />
      </label>
      <label>
        <input type="checkbox" name="damage" /> Damage reported
      </label>
      <label>
        <input type="checkbox" name="documents" /> Seller documents available
      </label>
      <button className="primary">Assess evidence</button>
      {result.length > 0 && (
        <div role="status">
          {result.map((x) => (
            <p key={x}>{x}</p>
          ))}
          <a
            href="https://www.fcc.gov/oet/ea/fccid"
            target="_blank"
            rel="noreferrer"
          >
            Open FCC ID search
          </a>
        </div>
      )}
    </form>
  );
}
