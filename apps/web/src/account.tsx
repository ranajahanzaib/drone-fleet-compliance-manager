import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
export function Account({
  getWorkspace,
  loadWorkspace,
}: {
  getWorkspace: () => unknown;
  loadWorkspace: (x: unknown) => void;
}) {
  const [email, setEmail] = useState(""),
    [password, setPassword] = useState(""),
    [message, setMessage] = useState("");
  const request = async (path: string, method: string, body?: unknown) => {
    const r = await fetch("/api/" + path, {
      method,
      headers: { "content-type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (!r.ok) throw Error("Request failed (" + r.status + ")");
    return r.json();
  };
  const action = useMutation({
    mutationFn: async (kind: string) => {
      if (kind === "save") {
        await request("workspace", "PUT", getWorkspace());
        return "Workspace saved to account";
      }
      if (kind === "load") {
        const data = (await request("workspace", "GET")) as {
          workspace: unknown;
        };
        if (data.workspace) loadWorkspace(data.workspace);
        return data.workspace ? "Workspace loaded" : "No saved workspace";
      }
      if (kind === "logout") {
        await request("auth/sign-out", "POST", {});
        return "Signed out";
      }
      await request(
        "auth/" + (kind === "register" ? "sign-up/email" : "sign-in/email"),
        "POST",
        { email, password, name: email.split("@")[0] },
      );
      return "Signed in";
    },
    onSuccess: setMessage,
    onError: (e) => setMessage(e.message),
  });
  return (
    <div className="panel">
      <h2>Account and cloud storage</h2>
      <p>Sign in to save or restore your workspace on the server.</p>
      <label>
        Email{" "}
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </label>
      <label>
        Password{" "}
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
      </label>
      <div>
        {[
          ["register", "Create account"],
          ["login", "Sign in"],
          ["save", "Save to account"],
          ["load", "Load from account"],
          ["logout", "Sign out"],
        ].map(([k, l]) => (
          <button
            key={k}
            disabled={action.isPending}
            onClick={() => action.mutate(k)}
          >
            {l}
          </button>
        ))}
      </div>
      <p role="status">{message}</p>
    </div>
  );
}
