"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function Dashboard() {
  const router = useRouter();

  const [profile, setProfile] = useState<any>(null);
  const [jobs, setJobs] = useState<any[]>([]);
  const [candidates, setCandidates] = useState<any[]>([]);
  const [companies, setCompanies] = useState<any[]>([]);
  const [activeCompany, setActiveCompany] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [candidateName, setCandidateName] = useState("");
  const [linkedin, setLinkedin] = useState("");
  const [search, setSearch] = useState("");
  const [selectedJob, setSelectedJob] = useState<string | null>(null);

  const [newCompanyName, setNewCompanyName] = useState("");
  const [newUserEmail, setNewUserEmail] = useState("");
  const [newUserPassword, setNewUserPassword] = useState("");
  const [newUserRole, setNewUserRole] = useState("customer");

  useEffect(() => {
    const loadUser = async () => {
      const { data: sessionData } = await supabase.auth.getSession();
      if (!sessionData.session) {
        router.push("/login");
        return;
      }

      const userId = sessionData.session.user.id;

      const { data: profileData } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", userId)
        .single();

      setProfile(profileData);

      if (profileData.role === "admin") {
        const { data: companyData } = await supabase
          .from("companies")
          .select("*");
        setCompanies(companyData || []);
      } else {
        setActiveCompany(profileData.company_id);
      }
    };

    loadUser();
  }, [router]);

  useEffect(() => {
    if (!activeCompany) return;

    const loadData = async () => {
      const { data: jobsData } = await supabase
        .from("jobs")
        .select("*")
        .eq("company_id", activeCompany);

      const { data: candidatesData } = await supabase
        .from("candidates")
        .select("*")
        .eq("company_id", activeCompany);

      setJobs(jobsData || []);
      setCandidates(candidatesData || []);
    };

    loadData();
  }, [activeCompany]);

  const createCompany = async () => {
    if (!newCompanyName) return;

    await supabase.from("companies").insert({
      name: newCompanyName,
    });

    setNewCompanyName("");

    const { data } = await supabase
      .from("companies")
      .select("*");

    setCompanies(data || []);
  };

  const createUser = async () => {
    if (!newUserEmail || !newUserPassword || !activeCompany)
      return;

    await fetch("/api/create-user", {
      method: "POST",
      body: JSON.stringify({
        email: newUserEmail,
        password: newUserPassword,
        role: newUserRole,
        company_id: activeCompany,
      }),
    });

    setNewUserEmail("");
    setNewUserPassword("");
  };

  const createJob = async () => {
    if (!title || !activeCompany) return;

    await supabase.from("jobs").insert({
      title,
      company_id: activeCompany,
      created_by: profile.id,
    });

    setTitle("");

    const { data } = await supabase
      .from("jobs")
      .select("*")
      .eq("company_id", activeCompany);

    setJobs(data || []);
  };

  const createCandidate = async (jobId: string) => {
    if (!candidateName || !activeCompany) return;

    await supabase.from("candidates").insert({
      name: candidateName,
      linkedin_url: linkedin,
      job_id: jobId,
      company_id: activeCompany,
      created_by: profile.id,
    });

    setCandidateName("");
    setLinkedin("");

    const { data } = await supabase
      .from("candidates")
      .select("*")
      .eq("company_id", activeCompany);

    setCandidates(data || []);
  };

  const updateStatus = async (
    candidateId: string,
    newStatus: string
  ) => {
    await supabase
      .from("candidates")
      .update({ status: newStatus })
      .eq("id", candidateId);

    const { data } = await supabase
      .from("candidates")
      .select("*")
      .eq("company_id", activeCompany);

    setCandidates(data || []);
  };

  const logout = async () => {
    await supabase.auth.signOut();
    router.push("/login");
  };

  if (!profile) return <div className="p-10">Loading...</div>;

  return (
    <div className="p-10 space-y-10">
      <div className="flex justify-between">
        <h1 className="text-3xl font-bold">Dashboard</h1>
        <Button onClick={logout}>Logout</Button>
      </div>

      {profile.role === "admin" && (
        <div className="border p-6 rounded space-y-6">
          <h2 className="text-xl font-semibold">
            Admin Panel
          </h2>

          <div className="space-y-2">
            <h3>Create Company</h3>
            <div className="flex gap-2">
              <Input
                placeholder="Company name"
                value={newCompanyName}
                onChange={(e) =>
                  setNewCompanyName(e.target.value)
                }
              />
              <Button onClick={createCompany}>
                Create
              </Button>
            </div>
          </div>

          <div>
            <h3>Select Company</h3>
            <select
              className="border rounded p-2"
              value={activeCompany || ""}
              onChange={(e) =>
                setActiveCompany(e.target.value)
              }
            >
              <option value="">Select</option>
              {companies.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          {activeCompany && (
            <div className="space-y-2">
              <h3>Create User</h3>
              <div className="flex gap-2">
                <Input
                  placeholder="Email"
                  value={newUserEmail}
                  onChange={(e) =>
                    setNewUserEmail(e.target.value)
                  }
                />
                <Input
                  placeholder="Password"
                  type="password"
                  value={newUserPassword}
                  onChange={(e) =>
                    setNewUserPassword(e.target.value)
                  }
                />
                <select
                  className="border rounded p-2"
                  value={newUserRole}
                  onChange={(e) =>
                    setNewUserRole(e.target.value)
                  }
                >
                  <option value="customer">
                    Customer
                  </option>
                  <option value="admin">
                    Admin
                  </option>
                </select>
                <Button onClick={createUser}>
                  Create
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      {activeCompany && (
        <>
          <div>
            <h2 className="font-semibold mb-2">
              Create Job
            </h2>
            <div className="flex gap-2">
              <Input
                placeholder="Job title"
                value={title}
                onChange={(e) =>
                  setTitle(e.target.value)
                }
              />
              <Button onClick={createJob}>
                Create
              </Button>
            </div>
          </div>

          <div className="flex gap-4">
            <Input
              placeholder="Search candidate"
              value={search}
              onChange={(e) =>
                setSearch(e.target.value)
              }
            />
          </div>

          {jobs.map((job) => (
            <div
              key={job.id}
              className="border p-6 rounded"
            >
              <h3 className="font-bold mb-4">
                {job.title}
              </h3>

              <div className="flex gap-2 mb-6">
                <Input
                  placeholder="Candidate name"
                  value={candidateName}
                  onChange={(e) =>
                    setCandidateName(e.target.value)
                  }
                />
                <Input
                  placeholder="LinkedIn URL"
                  value={linkedin}
                  onChange={(e) =>
                    setLinkedin(e.target.value)
                  }
                />
                <Button
                  onClick={() =>
                    createCandidate(job.id)
                  }
                >
                  Add
                </Button>
              </div>

              <div className="grid grid-cols-5 gap-4">
                {[
                  "applied",
                  "interview",
                  "offer",
                  "hired",
                  "rejected",
                ].map((status) => (
                  <div
                    key={status}
                    className="bg-gray-100 p-3 rounded"
                  >
                    <h4 className="capitalize font-semibold mb-3">
                      {status}
                    </h4>

                    {candidates
                      .filter(
                        (c) =>
                          c.job_id === job.id &&
                          c.status === status &&
                          c.name
                            .toLowerCase()
                            .includes(
                              search.toLowerCase()
                            )
                      )
                      .map((c) => (
                        <div
                          key={c.id}
                          className="bg-white p-3 rounded shadow mb-2"
                        >
                          <div>{c.name}</div>

                          <select
                            value={c.status}
                            onChange={(e) =>
                              updateStatus(
                                c.id,
                                e.target.value
                              )
                            }
                            className="border rounded mt-2 text-sm"
                          >
                            <option value="applied">
                              Applied
                            </option>
                            <option value="interview">
                              Interview
                            </option>
                            <option value="offer">
                              Offer
                            </option>
                            <option value="hired">
                              Hired
                            </option>
                            <option value="rejected">
                              Rejected
                            </option>
                          </select>
                        </div>
                      ))}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </>
      )}
    </div>
  );
}