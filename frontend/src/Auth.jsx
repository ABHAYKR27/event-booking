import { useState } from "react";
import { apiRequest, parseJwtUser } from "./api";

export default function Auth({ onLogin }) {
  const [register, setRegister] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setMessage("");
    setLoading(true);
    const address = email.trim().toLowerCase();

    try {
      if (register) {
        await apiRequest("/api/auth/register", {
          method: "POST",
          body: { email: address, password },
        });
      }

      const { token } = await apiRequest("/api/auth/login", {
        method: "POST",
        body: { email: address, password },
      });

      const account = parseJwtUser(token, address);
      if (!account) throw new Error("Invalid session token.");
      onLogin(account);
    } catch (err) {
      setMessage(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="login">
      <h1>{register ? "Create an account" : "Log in"}</h1>
      <p>Connected to MongoDB backend. Register or log in to continue.</p>
      <form onSubmit={submit}>
        <label>
          Email
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>
        <label>
          Password
          <input
            type="password"
            minLength={register ? 8 : undefined}
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>
        <button disabled={loading}>
          {loading ? "Please wait..." : register ? "Register" : "Log in"}
        </button>
      </form>
      <button
        type="button"
        onClick={() => {
          setRegister(!register);
          setMessage("");
        }}
      >
        {register ? "Back to login" : "Create a customer account"}
      </button>
      {message && <p role="alert">{message}</p>}
    </main>
  );
}
