import React, { useState, useEffect } from "react";

interface Group {
  id: string;
  name: string;
  description: string;
  members: string[];
  createdAt: string;
}

export default function GroupList() {
  const [groups, setGroups] = useState<Group[]>([]);
  const [newGroup, setNewGroup] = useState({
    name: "",
    description: "",
    members: [] as string[],
  });

  useEffect(() => {
    fetchGroups();
  }, []);

  const fetchGroups = async () => {
    try {
      const res = await fetch("/api/groups");
      const data = await res.json();
      setGroups(data || []);
    } catch (error) {
      console.error("Failed to fetch groups", error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await fetch("/api/groups", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newGroup),
      });
      setNewGroup({
        name: "",
        description: "",
        members: [],
      });
      fetchGroups();
    } catch (error) {
      console.error("Failed to create group", error);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl p-6 shadow-sm">
        <h2 className="text-xl font-bold text-gray-900 mb-4">Create New Group</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Group Name
            </label>
            <input
              type="text"
              value={newGroup.name}
              onChange={(e) => 
                setNewGroup({ ...newGroup, name: e.target.value })}
              placeholder="e.g., Travel Group, Roomies"
              required
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Description
            </label>
            <textarea
              value={newGroup.description}
              onChange={(e) => 
                setNewGroup({ ...newGroup, description: e.target.value })}
              placeholder="Optional description"
              rows={3}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:outline-none resize-none"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Members (comma-separated emails)
            </label>
            <textarea
              value={newGroup.members.join(", ")}
              onChange={(e) => 
                setNewGroup({ ...newGroup, members: e.target.value.split(",").map((s: string) => s.trim()).filter((s: string) => s) })}
              placeholder="member1@example.com, member2@example.com"
              rows={3}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:outline-none resize-none"
            />
          </div>
          <button
            type="submit"
            className="w-full bg-[var(--primary-color)] text-white py-3 rounded-lg font-medium hover:opacity-90 transition-opacity"
          >
            Create Group
          </button>
        </form>
      </div>

      <div>
        <h2 className="text-xl font-bold text-gray-900 mb-4">Groups</h2>
        {groups.length === 0 && (
          <p className="text-gray-500">No groups yet</p>
        )}
        <div className="overflow-x-auto">
          <table className="w-full min-w-table bg-white rounded-xl shadow-sm">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="p-4 text-left text-gray-600 font-medium">Group Name</th>
                <th className="p-4 text-left text-gray-600 font-medium">Members</th>
                <th className="p-4 text-left text-gray-600 font-medium">Created</th>
                <th className="p-4 text-left text-gray-600 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {groups.map((group) => (
                <tr key={group.id} className="border-b border-gray-200 hover:bg-gray-50">
                  <td className="p-4">{group.name}</td>
                  <td className="p-4">
                    {group.members.map((email: string) => (
                      <span key={email} className="inline-flex items-center px-2 py-1 bg-gray-100 rounded text-xs mr-1">
                        {email}
                      </span>
                    ))}
                  </td>
                  <td className="p-4">{new Date(group.createdAt).toLocaleDateString()}</td>
                  <td className="p-4">
                    <button className="text-primary text-sm hover:underline">
                      Manage
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}