"use client";

import Link from "next/link";
import { useState } from "react";

export default function CreateGroupPage() {
  const [groupName, setGroupName] = useState("");
  const [description, setDescription] = useState("");
  const [members, setMembers] = useState("");
  const [message, setMessage] = useState("");

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!groupName.trim()) {
      setMessage("Please give your group a name.");
      return;
    }
    setMessage("Group created! Connect the backend API to save it.");
  }

  return (
    <div className="app-screen">
      <div className="app-container">
        <div className="app-topbar">
          <Link href="/signin" className="back-button" aria-label="Back to sign in">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M15 18l-6-6 6-6" />
            </svg>
          </Link>
          <span className="wordmark text-[22px]">evenly</span>
          <span className="w-10" aria-hidden="true" />
        </div>

        <div className="pt-8">
          <h1 className="app-heading">
            Create a group
            <span style={{ color: "#178a6c" }}>.</span>
          </h1>
          <p className="app-subtext">
            Add the people you share costs with — roommates, travel buddies, or your partner.
          </p>
        </div>

        <form onSubmit={handleSubmit} noValidate className="mt-8">
          <div>
            <label htmlFor="groupName" className="form-label">
              Group name
            </label>
            <input
              id="groupName"
              type="text"
              placeholder="e.g., Travel Group, Roomies"
              value={groupName}
              onChange={(e) => setGroupName(e.target.value)}
              className="input-field"
              required
            />
          </div>

          <div className="app-field">
            <label htmlFor="description" className="form-label">
              Description <span className="font-normal text-[#8aa39c]">(optional)</span>
            </label>
            <textarea
              id="description"
              rows={3}
              placeholder="What is this group for?"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="input-field resize-none"
            />
          </div>

          <div className="app-field">
            <label htmlFor="members" className="form-label">
              Members
            </label>
            <textarea
              id="members"
              rows={3}
              placeholder="member1@example.com, member2@example.com"
              value={members}
              onChange={(e) => setMembers(e.target.value)}
              className="input-field resize-none"
            />
            <p className="mt-1.5 text-xs text-[#8aa39c]">
              Separate emails with commas.
            </p>
          </div>

          {message && (
            <p
              role="status"
              className="mt-4 rounded-xl px-4 py-3 text-sm"
              style={{ background: "#e6f5f0", color: "#0f6b52" }}
            >
              {message}
            </p>
          )}

          <button type="submit" className="btn-primary mt-7 w-full">
            Create group
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-[#5b726b]">
          <Link href="/signin" className="app-link">
            Back to sign in
          </Link>
        </p>

        <div className="mt-auto pb-8 pt-10 text-center text-xs text-[#8aa39c]">
          Shared expenses, settled fairly.
        </div>
      </div>
    </div>
  );
}
