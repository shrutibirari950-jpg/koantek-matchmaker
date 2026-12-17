import React, { FormEvent, useEffect, useMemo, useState } from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, NavLink, Navigate, Outlet, Route, Routes } from 'react-router-dom';

// --- types/index.ts ---
export interface Skill {
  id: number;
  name: string;
}

export interface Employee {
  id: number;
  employee_code: string;
  full_name: string;
  email: string;
  job_title: string;
  years_of_experience: number;
  current_project_name: string | null;
  project_description: string | null;
  domain: string | null;
  availability_for_collaboration: boolean;
  skills: Skill[];
  created_at: string;
  updated_at: string;
}

export interface EmployeeInput {
  employee_code: string;
  full_name: string;
  email: string;
  job_title: string;
  years_of_experience: number;
  current_project_name?: string;
  project_description?: string;
  domain?: string;
  availability_for_collaboration: boolean;
  skill_names: string[];
}

export interface Project {
  id: number;
  project_name: string;
  project_domain: string;
  technologies_used: string;
  project_description: string;
  employee_id: number;
  is_current: boolean;
  created_at: string;
  updated_at: string;
}

export type RequestType = 'Knowledge Sharing' | 'Technical Review';
export type RequestStatus = 'Pending' | 'Accepted' | 'Rejected';

export interface CollaborationRequest {
  id: number;
  requester_id: number;
  receiver_id: number;
  request_type: RequestType;
  topic: string;
  description: string;
  status: RequestStatus;
  created_at: string;
}

export interface DashboardStats {
  total_employees: number;
  total_skills: number;
  total_active_projects: number;
  pending_collaboration_requests: number;
  recent_employees: {
    id: number;
    full_name: string;
    job_title: string;
    created_at: string;
  }[];
}

export interface EmployeeSearchResult {
  id: number;
  employee_code: string;
  full_name: string;
  job_title: string;
  years_of_experience: number;
  skills: Skill[];
  current_project_name: string | null;
  domain: string | null;
  availability_for_collaboration: boolean;
}

// --- services/api.ts ---
const JSON_HEADERS = { 'Content-Type': 'application/json' };

async function handleResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      const body = (await response.json()) as { detail?: string };
      if (body.detail) {
        message = body.detail;
      }
    } catch {
      // Keep default message when body is not JSON
    }
    throw new Error(message);
  }
  if (response.status === 204) {
    return undefined as T;
  }
  return (await response.json()) as T;
}

export const api = {
  getDashboardStats: () => fetch('/api/dashboard/stats').then(handleResponse<DashboardStats>),

  listEmployees: () => fetch('/api/employees').then(handleResponse<Employee[]>),
  getEmployee: (id: number) => fetch(`/api/employees/${id}`).then(handleResponse<Employee>),
  createEmployee: (payload: EmployeeInput) =>
    fetch('/api/employees', {
      method: 'POST',
      headers: JSON_HEADERS,
      body: JSON.stringify(payload),
    }).then(handleResponse<Employee>),
  updateEmployee: (id: number, payload: Partial<EmployeeInput>) =>
    fetch(`/api/employees/${id}`, {
      method: 'PUT',
      headers: JSON_HEADERS,
      body: JSON.stringify(payload),
    }).then(handleResponse<Employee>),
  deleteEmployee: (id: number) =>
    fetch(`/api/employees/${id}`, { method: 'DELETE' }).then(handleResponse<void>),

  listSkills: () => fetch('/api/skills').then(handleResponse<Skill[]>),
  createSkill: (name: string) =>
    fetch('/api/skills', {
      method: 'POST',
      headers: JSON_HEADERS,
      body: JSON.stringify({ name }),
    }).then(handleResponse<Skill>),

  listProjects: () => fetch('/api/projects').then(handleResponse<Project[]>),
  createProject: (payload: Omit<Project, 'id' | 'created_at' | 'updated_at'>) =>
    fetch('/api/projects', {
      method: 'POST',
      headers: JSON_HEADERS,
      body: JSON.stringify(payload),
    }).then(handleResponse<Project>),
  updateProject: (
    id: number,
    payload: Partial<Omit<Project, 'id' | 'created_at' | 'updated_at'>>,
  ) =>
    fetch(`/api/projects/${id}`, {
      method: 'PUT',
      headers: JSON_HEADERS,
      body: JSON.stringify(payload),
    }).then(handleResponse<Project>),
  deleteProject: (id: number) =>
    fetch(`/api/projects/${id}`, { method: 'DELETE' }).then(handleResponse<void>),

  searchEmployees: (params: Record<string, string | number | string[]>) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value === '' || value === undefined) {
        return;
      }
      if (Array.isArray(value)) {
        value.forEach((item) => query.append(key, item));
      } else {
        query.set(key, String(value));
      }
    });
    return fetch(`/api/search?${query.toString()}`).then(handleResponse<EmployeeSearchResult[]>);
  },

  createRequest: (payload: {
    requester_id: number;
    receiver_id: number;
    request_type: RequestType;
    topic: string;
    description: string;
  }) =>
    fetch('/api/requests', {
      method: 'POST',
      headers: JSON_HEADERS,
      body: JSON.stringify(payload),
    }).then(handleResponse<CollaborationRequest>),

  listSentRequests: (employeeId: number) =>
    fetch(`/api/requests/sent/${employeeId}`).then(handleResponse<CollaborationRequest[]>),
  listReceivedRequests: (employeeId: number) =>
    fetch(`/api/requests/received/${employeeId}`).then(handleResponse<CollaborationRequest[]>),
  updateRequestStatus: (requestId: number, status: RequestStatus) =>
    fetch(`/api/requests/${requestId}/status`, {
      method: 'PATCH',
      headers: JSON_HEADERS,
      body: JSON.stringify({ status }),
    }).then(handleResponse<CollaborationRequest>),
};

// --- components/Alert.tsx ---
interface AlertProps {
  type: 'success' | 'error' | 'info';
  message: string;
  onClose?: () => void;
}

export function Alert({ type, message, onClose }: AlertProps) {
  return (
    <div className={`alert alert-${type}`} role="status">
      <span>{message}</span>
      {onClose ? (
        <button type="button" className="link-button" onClick={onClose}>
          Dismiss
        </button>
      ) : null}
    </div>
  );
}

// --- components/Loading.tsx ---
export function Loading({ label = 'Loading...' }: { label?: string }) {
  return <p className="loading">{label}</p>;
}

// --- components/Layout.tsx ---

const navItems = [
  { to: '/', label: 'Dashboard' },
  { to: '/employees', label: 'Employees' },
  { to: '/skills', label: 'Skills' },
  { to: '/projects', label: 'Projects' },
  { to: '/search', label: 'Find Experts' },
  { to: '/requests', label: 'Collaboration Requests' },
];

export function Layout() {
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <h1>Koantek Matchmaker</h1>
          <p>Skill & Knowledge Sharing</p>
        </div>
        <nav>
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}
              end={item.to === '/'}
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
      </aside>
      <main className="content">
        <Outlet />
      </main>
    </div>
  );
}

// --- pages/DashboardPage.tsx ---

export function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .getDashboardStats()
      .then(setStats)
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <Loading />;
  }
  if (error || !stats) {
    return <Alert type="error" message={error ?? 'Unable to load dashboard'} />;
  }

  const cards = [
    { label: 'Total Employees', value: stats.total_employees },
    { label: 'Registered Skills', value: stats.total_skills },
    { label: 'Active Projects', value: stats.total_active_projects },
    { label: 'Pending Requests', value: stats.pending_collaboration_requests },
  ];

  return (
    <div>
      <header className="page-header">
        <h2>Dashboard</h2>
        <p>Overview of consultants, skills, and collaboration activity.</p>
      </header>

      <div className="card-grid">
        {cards.map((card) => (
          <article key={card.label} className="card stat-card">
            <p className="stat-label">{card.label}</p>
            <p className="stat-value">{card.value}</p>
          </article>
        ))}
      </div>

      <section className="card">
        <h3>Recently Added Employees</h3>
        {stats.recent_employees.length === 0 ? (
          <p className="muted">No employees yet. Add profiles from the Employees page.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Job Title</th>
                <th>Joined</th>
              </tr>
            </thead>
            <tbody>
              {stats.recent_employees.map((employee) => (
                <tr key={employee.id}>
                  <td>{employee.full_name}</td>
                  <td>{employee.job_title}</td>
                  <td>{new Date(employee.created_at).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}

// --- pages/EmployeesPage.tsx ---

const emptyForm: EmployeeInput = {
  employee_code: '',
  full_name: '',
  email: '',
  job_title: '',
  years_of_experience: 0,
  current_project_name: '',
  project_description: '',
  domain: '',
  availability_for_collaboration: true,
  skill_names: [],
};

export function EmployeesPage() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [form, setForm] = useState<EmployeeInput>(emptyForm);
  const [skillsInput, setSkillsInput] = useState('');
  const [editingId, setEditingId] = useState<number | null>(null);
  const [filter, setFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadEmployees = () => {
    setLoading(true);
    api
      .listEmployees()
      .then(setEmployees)
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadEmployees();
  }, []);

  const filtered = useMemo(() => {
    const needle = filter.toLowerCase();
    return employees.filter(
      (employee) =>
        employee.full_name.toLowerCase().includes(needle) ||
        employee.job_title.toLowerCase().includes(needle) ||
        employee.employee_code.toLowerCase().includes(needle),
    );
  }, [employees, filter]);

  const startEdit = (employee: Employee) => {
    setEditingId(employee.id);
    setForm({
      employee_code: employee.employee_code,
      full_name: employee.full_name,
      email: employee.email,
      job_title: employee.job_title,
      years_of_experience: employee.years_of_experience,
      current_project_name: employee.current_project_name ?? '',
      project_description: employee.project_description ?? '',
      domain: employee.domain ?? '',
      availability_for_collaboration: employee.availability_for_collaboration,
      skill_names: employee.skills.map((skill) => skill.name),
    });
    setSkillsInput(employee.skills.map((skill) => skill.name).join(', '));
  };

  const resetForm = () => {
    setEditingId(null);
    setForm(emptyForm);
    setSkillsInput('');
  };

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setMessage(null);

    if (!form.employee_code || !form.full_name || !form.email || !form.job_title) {
      setError('Please fill in required fields.');
      return;
    }

    const payload: EmployeeInput = {
      ...form,
      years_of_experience: Number(form.years_of_experience),
      skill_names: skillsInput
        .split(',')
        .map((skill) => skill.trim())
        .filter(Boolean),
    };

    try {
      if (editingId) {
        await api.updateEmployee(editingId, payload);
        setMessage('Employee updated successfully.');
      } else {
        await api.createEmployee(payload);
        setMessage('Employee created successfully.');
      }
      resetForm();
      loadEmployees();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const onDelete = async (id: number) => {
    if (!window.confirm('Delete this employee?')) {
      return;
    }
    try {
      await api.deleteEmployee(id);
      setMessage('Employee deleted.');
      loadEmployees();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  return (
    <div>
      <header className="page-header">
        <h2>Employee Profiles</h2>
        <p>Create and maintain consultant profiles with skills and project context.</p>
      </header>

      {message ? <Alert type="success" message={message} onClose={() => setMessage(null)} /> : null}
      {error ? <Alert type="error" message={error} onClose={() => setError(null)} /> : null}

      <div className="two-column">
        <form className="card form-card" onSubmit={onSubmit}>
          <h3>{editingId ? 'Edit Employee' : 'Add Employee'}</h3>
          <label>
            Employee ID *
            <input
              value={form.employee_code}
              onChange={(e) => setForm({ ...form, employee_code: e.target.value })}
              placeholder="EMP-1001"
            />
          </label>
          <label>
            Full Name *
            <input
              value={form.full_name}
              onChange={(e) => setForm({ ...form, full_name: e.target.value })}
            />
          </label>
          <label>
            Email *
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </label>
          <label>
            Job Title *
            <input
              value={form.job_title}
              onChange={(e) => setForm({ ...form, job_title: e.target.value })}
            />
          </label>
          <label>
            Years of Experience
            <input
              type="number"
              min={0}
              value={form.years_of_experience}
              onChange={(e) =>
                setForm({ ...form, years_of_experience: Number(e.target.value) })
              }
            />
          </label>
          <label>
            Technical Skills (comma-separated)
            <input
              value={skillsInput}
              onChange={(e) => setSkillsInput(e.target.value)}
              placeholder="Python, SQL, FastAPI"
            />
          </label>
          <label>
            Current Project
            <input
              value={form.current_project_name}
              onChange={(e) => setForm({ ...form, current_project_name: e.target.value })}
            />
          </label>
          <label>
            Project Description
            <textarea
              value={form.project_description}
              onChange={(e) => setForm({ ...form, project_description: e.target.value })}
              rows={3}
            />
          </label>
          <label>
            Domain
            <input
              value={form.domain}
              onChange={(e) => setForm({ ...form, domain: e.target.value })}
            />
          </label>
          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={form.availability_for_collaboration}
              onChange={(e) =>
                setForm({ ...form, availability_for_collaboration: e.target.checked })
              }
            />
            Available for collaboration
          </label>
          <div className="button-row">
            <button type="submit">{editingId ? 'Save Changes' : 'Add Employee'}</button>
            {editingId ? (
              <button type="button" className="secondary" onClick={resetForm}>
                Cancel
              </button>
            ) : null}
          </div>
        </form>

        <section className="card">
          <div className="toolbar">
            <h3>Employee Directory</h3>
            <input
              className="search-input"
              placeholder="Search by name, title, or ID"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            />
          </div>
          {loading ? (
            <Loading />
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Title</th>
                  <th>Skills</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((employee) => (
                  <tr key={employee.id}>
                    <td>
                      <strong>{employee.full_name}</strong>
                      <div className="muted">{employee.employee_code}</div>
                    </td>
                    <td>{employee.job_title}</td>
                    <td>{employee.skills.map((skill) => skill.name).join(', ') || '—'}</td>
                    <td className="actions">
                      <button type="button" className="link-button" onClick={() => startEdit(employee)}>
                        Edit
                      </button>
                      <button
                        type="button"
                        className="link-button danger"
                        onClick={() => onDelete(employee.id)}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      </div>
    </div>
  );
}

// --- pages/SkillsPage.tsx ---

export function SkillsPage() {
  const [skills, setSkills] = useState<Skill[]>([]);
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadSkills = () => {
    setLoading(true);
    api
      .listSkills()
      .then(setSkills)
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadSkills();
  }, []);

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setMessage(null);
    try {
      await api.createSkill(name.trim());
      setName('');
      setMessage('Skill added to catalog.');
      loadSkills();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  return (
    <div>
      <header className="page-header">
        <h2>Skills Catalog</h2>
        <p>Normalized skill list used for employee profiles and expert search.</p>
      </header>

      {message ? <Alert type="success" message={message} onClose={() => setMessage(null)} /> : null}
      {error ? <Alert type="error" message={error} onClose={() => setError(null)} /> : null}

      <div className="two-column">
        <form className="card form-card" onSubmit={onSubmit}>
          <h3>Add Skill</h3>
          <label>
            Skill Name
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Databricks"
              required
            />
          </label>
          <button type="submit">Create Skill</button>
        </form>

        <section className="card">
          <h3>All Skills ({skills.length})</h3>
          {loading ? (
            <Loading />
          ) : (
            <ul className="tag-list">
              {skills.map((skill) => (
                <li key={skill.id} className="tag">
                  {skill.name}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

// --- pages/ProjectsPage.tsx ---

export function ProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState({
    project_name: '',
    project_domain: '',
    technologies_used: '',
    project_description: '',
    employee_id: 0,
    is_current: true,
  });

  const loadData = () => {
    setLoading(true);
    Promise.all([api.listProjects(), api.listEmployees()])
      .then(([projectRows, employeeRows]) => {
        setProjects(projectRows);
        setEmployees(employeeRows);
        if (employeeRows.length > 0 && form.employee_id === 0) {
          setForm((prev) => ({ ...prev, employee_id: employeeRows[0].id }));
        }
      })
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadData();
  }, []);

  const employeeName = (id: number) =>
    employees.find((employee) => employee.id === id)?.full_name ?? `Employee #${id}`;

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setMessage(null);
    try {
      await api.createProject(form);
      setMessage('Project registered.');
      setForm({
        project_name: '',
        project_domain: '',
        technologies_used: '',
        project_description: '',
        employee_id: employees[0]?.id ?? 0,
        is_current: true,
      });
      loadData();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const onDelete = async (id: number) => {
    if (!window.confirm('Delete this project?')) {
      return;
    }
    try {
      await api.deleteProject(id);
      setMessage('Project deleted.');
      loadData();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  return (
    <div>
      <header className="page-header">
        <h2>Projects</h2>
        <p>Track client engagements and technologies in use.</p>
      </header>

      {message ? <Alert type="success" message={message} onClose={() => setMessage(null)} /> : null}
      {error ? <Alert type="error" message={error} onClose={() => setError(null)} /> : null}

      <div className="two-column">
        <form className="card form-card" onSubmit={onSubmit}>
          <h3>Register Project</h3>
          <label>
            Project Name
            <input
              value={form.project_name}
              onChange={(e) => setForm({ ...form, project_name: e.target.value })}
              required
            />
          </label>
          <label>
            Domain
            <input
              value={form.project_domain}
              onChange={(e) => setForm({ ...form, project_domain: e.target.value })}
              required
            />
          </label>
          <label>
            Technologies Used
            <input
              value={form.technologies_used}
              onChange={(e) => setForm({ ...form, technologies_used: e.target.value })}
              required
            />
          </label>
          <label>
            Description
            <textarea
              rows={3}
              value={form.project_description}
              onChange={(e) => setForm({ ...form, project_description: e.target.value })}
              required
            />
          </label>
          <label>
            Employee
            <select
              value={form.employee_id}
              onChange={(e) => setForm({ ...form, employee_id: Number(e.target.value) })}
            >
              {employees.map((employee) => (
                <option key={employee.id} value={employee.id}>
                  {employee.full_name}
                </option>
              ))}
            </select>
          </label>
          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={form.is_current}
              onChange={(e) => setForm({ ...form, is_current: e.target.checked })}
            />
            Current project for this employee
          </label>
          <button type="submit" disabled={employees.length === 0}>
            Save Project
          </button>
        </form>

        <section className="card">
          <h3>Project List</h3>
          {loading ? (
            <Loading />
          ) : projects.length === 0 ? (
            <p className="muted">No projects yet.</p>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Project</th>
                  <th>Domain</th>
                  <th>Employee</th>
                  <th>Current</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {projects.map((project) => (
                  <tr key={project.id}>
                    <td>{project.project_name}</td>
                    <td>{project.project_domain}</td>
                    <td>{employeeName(project.employee_id)}</td>
                    <td>{project.is_current ? 'Yes' : 'No'}</td>
                    <td>
                      <button
                        type="button"
                        className="link-button danger"
                        onClick={() => onDelete(project.id)}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      </div>
    </div>
  );
}

// --- pages/SearchPage.tsx ---

export function SearchPage() {
  const [skill, setSkill] = useState('Python');
  const [extraSkills, setExtraSkills] = useState('');
  const [jobTitle, setJobTitle] = useState('');
  const [minExperience, setMinExperience] = useState('');
  const [domain, setDomain] = useState('');
  const [results, setResults] = useState<EmployeeSearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searched, setSearched] = useState(false);

  const onSearch = async (event: FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setError(null);
    setSearched(true);

    const skillsList = extraSkills
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);

    try {
      const data = await api.searchEmployees({
        skill: skill.trim() || undefined,
        skills: skillsList.length > 0 ? skillsList : undefined,
        job_title: jobTitle.trim() || undefined,
        min_experience: minExperience ? Number(minExperience) : undefined,
        domain: domain.trim() || undefined,
      });
      setResults(data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <header className="page-header">
        <h2>Find Experts</h2>
        <p>Search colleagues by technical skills, role, experience, and project domain.</p>
      </header>

      {error ? <Alert type="error" message={error} onClose={() => setError(null)} /> : null}

      <form className="card form-card search-form" onSubmit={onSearch}>
        <div className="form-grid">
          <label>
            Primary Skill
            <input value={skill} onChange={(e) => setSkill(e.target.value)} />
          </label>
          <label>
            Additional Skills (comma-separated, AND logic)
            <input
              value={extraSkills}
              onChange={(e) => setExtraSkills(e.target.value)}
              placeholder="SQL, Databricks"
            />
          </label>
          <label>
            Job Title Contains
            <input value={jobTitle} onChange={(e) => setJobTitle(e.target.value)} />
          </label>
          <label>
            Minimum Experience (years)
            <input
              type="number"
              min={0}
              value={minExperience}
              onChange={(e) => setMinExperience(e.target.value)}
            />
          </label>
          <label>
            Project Domain
            <input value={domain} onChange={(e) => setDomain(e.target.value)} />
          </label>
        </div>
        <button type="submit">Search</button>
      </form>

      <section className="card">
        <h3>Matching Employees</h3>
        {loading ? (
          <Loading />
        ) : !searched ? (
          <p className="muted">Run a search to see matches.</p>
        ) : results.length === 0 ? (
          <p className="muted">No employees matched your criteria.</p>
        ) : (
          <div className="result-list">
            {results.map((employee) => (
              <article key={employee.id} className="result-card">
                <div>
                  <h4>{employee.full_name}</h4>
                  <p className="muted">
                    {employee.job_title} · {employee.years_of_experience} years
                  </p>
                </div>
                <p>
                  <strong>Skills:</strong>{' '}
                  {employee.skills.map((item) => item.name).join(', ')}
                </p>
                <p>
                  <strong>Current project:</strong> {employee.current_project_name ?? '—'}
                </p>
                <p>
                  <strong>Domain:</strong> {employee.domain ?? '—'}
                </p>
                <p>
                  <strong>Availability:</strong>{' '}
                  {employee.availability_for_collaboration ? 'Open' : 'Limited'}
                </p>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

// --- pages/RequestsPage.tsx ---

export function RequestsPage() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [viewerId, setViewerId] = useState(0);
  const [sent, setSent] = useState<CollaborationRequest[]>([]);
  const [received, setReceived] = useState<CollaborationRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState({
    requester_id: 0,
    receiver_id: 0,
    request_type: 'Knowledge Sharing' as RequestType,
    topic: '',
    description: '',
  });

  const employeeName = (id: number) =>
    employees.find((employee) => employee.id === id)?.full_name ?? `#${id}`;

  const loadEmployees = async () => {
    const rows = await api.listEmployees();
    setEmployees(rows);
    if (rows.length > 0) {
      setViewerId(rows[0].id);
      setForm((prev) => ({
        ...prev,
        requester_id: rows[0].id,
        receiver_id: rows[1]?.id ?? rows[0].id,
      }));
    }
  };

  const loadRequests = async (employeeId: number) => {
    if (!employeeId) {
      return;
    }
    setLoading(true);
    try {
      const [sentRows, receivedRows] = await Promise.all([
        api.listSentRequests(employeeId),
        api.listReceivedRequests(employeeId),
      ]);
      setSent(sentRows);
      setReceived(receivedRows);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEmployees().catch((err: Error) => setError(err.message));
  }, []);

  useEffect(() => {
    loadRequests(viewerId).catch((err: Error) => setError(err.message));
  }, [viewerId]);

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setMessage(null);
    try {
      await api.createRequest(form);
      setMessage('Collaboration request sent.');
      setForm((prev) => ({ ...prev, topic: '', description: '' }));
      await loadRequests(viewerId);
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const updateStatus = async (requestId: number, status: 'Accepted' | 'Rejected') => {
    try {
      await api.updateRequestStatus(requestId, status);
      setMessage(`Request ${status.toLowerCase()}.`);
      await loadRequests(viewerId);
    } catch (err) {
      setError((err as Error).message);
    }
  };

  return (
    <div>
      <header className="page-header">
        <h2>Collaboration Requests</h2>
        <p>Request knowledge sharing or technical reviews from matched colleagues.</p>
      </header>

      {message ? <Alert type="success" message={message} onClose={() => setMessage(null)} /> : null}
      {error ? <Alert type="error" message={error} onClose={() => setError(null)} /> : null}

      <div className="card toolbar">
        <label>
          Viewing as employee
          <select value={viewerId} onChange={(e) => setViewerId(Number(e.target.value))}>
            {employees.map((employee) => (
              <option key={employee.id} value={employee.id}>
                {employee.full_name}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="two-column">
        <form className="card form-card" onSubmit={onSubmit}>
          <h3>New Request</h3>
          <label>
            Requester
            <select
              value={form.requester_id}
              onChange={(e) => setForm({ ...form, requester_id: Number(e.target.value) })}
            >
              {employees.map((employee) => (
                <option key={employee.id} value={employee.id}>
                  {employee.full_name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Receiver
            <select
              value={form.receiver_id}
              onChange={(e) => setForm({ ...form, receiver_id: Number(e.target.value) })}
            >
              {employees.map((employee) => (
                <option key={employee.id} value={employee.id}>
                  {employee.full_name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Request Type
            <select
              value={form.request_type}
              onChange={(e) =>
                setForm({ ...form, request_type: e.target.value as RequestType })
              }
            >
              <option value="Knowledge Sharing">Knowledge Sharing</option>
              <option value="Technical Review">Technical Review</option>
            </select>
          </label>
          <label>
            Topic
            <input
              value={form.topic}
              onChange={(e) => setForm({ ...form, topic: e.target.value })}
              required
            />
          </label>
          <label>
            Description
            <textarea
              rows={4}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              required
            />
          </label>
          <button type="submit" disabled={employees.length < 1}>
            Send Request
          </button>
        </form>

        <div className="stack">
          <section className="card">
            <h3>Received</h3>
            {loading ? (
              <Loading />
            ) : received.length === 0 ? (
              <p className="muted">No received requests.</p>
            ) : (
              received.map((request) => (
                <article key={request.id} className="request-item">
                  <p>
                    <strong>{request.topic}</strong> ({request.request_type})
                  </p>
                  <p className="muted">From {employeeName(request.requester_id)}</p>
                  <p>{request.description}</p>
                  <p>
                    Status: <span className="badge">{request.status}</span>
                  </p>
                  {request.status === 'Pending' ? (
                    <div className="button-row">
                      <button type="button" onClick={() => updateStatus(request.id, 'Accepted')}>
                        Accept
                      </button>
                      <button
                        type="button"
                        className="secondary"
                        onClick={() => updateStatus(request.id, 'Rejected')}
                      >
                        Reject
                      </button>
                    </div>
                  ) : null}
                </article>
              ))
            )}
          </section>

          <section className="card">
            <h3>Sent</h3>
            {loading ? (
              <Loading />
            ) : sent.length === 0 ? (
              <p className="muted">No sent requests.</p>
            ) : (
              sent.map((request) => (
                <article key={request.id} className="request-item">
                  <p>
                    <strong>{request.topic}</strong> ({request.request_type})
                  </p>
                  <p className="muted">To {employeeName(request.receiver_id)}</p>
                  <p>{request.description}</p>
                  <p>
                    Status: <span className="badge">{request.status}</span>
                  </p>
                </article>
              ))
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

function AppRoutes() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<DashboardPage />} />
        <Route path='employees' element={<EmployeesPage />} />
        <Route path='skills' element={<SkillsPage />} />
        <Route path='projects' element={<ProjectsPage />} />
        <Route path='search' element={<SearchPage />} />
        <Route path='requests' element={<RequestsPage />} />
        <Route path='*' element={<Navigate to='/' replace />} />
      </Route>
    </Routes>
  );
}

const style = document.createElement('style');
style.textContent = ":root {\n  color-scheme: light;\n  font-family: 'Segoe UI', system-ui, -apple-system, sans-serif;\n  line-height: 1.5;\n  color: #0f172a;\n  background: #f1f5f9;\n}\n\n* {\n  box-sizing: border-box;\n}\n\nbody {\n  margin: 0;\n  min-height: 100vh;\n}\n\nh1,\nh2,\nh3,\nh4,\np {\n  margin-top: 0;\n}\n\n.app-shell {\n  display: grid;\n  grid-template-columns: 260px 1fr;\n  min-height: 100vh;\n}\n\n.sidebar {\n  background: #0f2942;\n  color: #e2e8f0;\n  padding: 1.5rem 1rem;\n}\n\n.brand h1 {\n  font-size: 1.1rem;\n  margin-bottom: 0.25rem;\n}\n\n.brand p {\n  margin: 0;\n  font-size: 0.85rem;\n  color: #94a3b8;\n}\n\nnav {\n  display: flex;\n  flex-direction: column;\n  gap: 0.35rem;\n  margin-top: 1.5rem;\n}\n\n.nav-link {\n  color: #cbd5e1;\n  text-decoration: none;\n  padding: 0.55rem 0.75rem;\n  border-radius: 0.5rem;\n}\n\n.nav-link:hover,\n.nav-link.active {\n  background: #1d4ed8;\n  color: #fff;\n}\n\n.content {\n  padding: 1.5rem;\n}\n\n.page-header {\n  margin-bottom: 1rem;\n}\n\n.page-header p {\n  color: #475569;\n}\n\n.card {\n  background: #fff;\n  border: 1px solid #e2e8f0;\n  border-radius: 0.75rem;\n  padding: 1rem;\n  box-shadow: 0 1px 2px rgb(15 23 42 / 6%);\n}\n\n.card-grid {\n  display: grid;\n  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));\n  gap: 1rem;\n  margin-bottom: 1rem;\n}\n\n.stat-card .stat-label {\n  margin: 0;\n  color: #64748b;\n  font-size: 0.9rem;\n}\n\n.stat-card .stat-value {\n  margin: 0.35rem 0 0;\n  font-size: 1.8rem;\n  font-weight: 700;\n}\n\n.two-column {\n  display: grid;\n  grid-template-columns: minmax(280px, 360px) 1fr;\n  gap: 1rem;\n}\n\n.stack {\n  display: flex;\n  flex-direction: column;\n  gap: 1rem;\n}\n\n.form-card label {\n  display: flex;\n  flex-direction: column;\n  gap: 0.35rem;\n  margin-bottom: 0.75rem;\n  font-size: 0.9rem;\n}\n\ninput,\ntextarea,\nselect,\nbutton {\n  font: inherit;\n}\n\ninput,\ntextarea,\nselect {\n  border: 1px solid #cbd5e1;\n  border-radius: 0.5rem;\n  padding: 0.5rem 0.65rem;\n}\n\nbutton {\n  border: none;\n  border-radius: 0.5rem;\n  background: #2563eb;\n  color: #fff;\n  padding: 0.55rem 0.9rem;\n  cursor: pointer;\n}\n\nbutton.secondary {\n  background: #64748b;\n}\n\nbutton:disabled {\n  opacity: 0.6;\n  cursor: not-allowed;\n}\n\n.link-button {\n  background: none;\n  color: #2563eb;\n  padding: 0;\n  border: none;\n  cursor: pointer;\n}\n\n.link-button.danger {\n  color: #dc2626;\n}\n\n.button-row {\n  display: flex;\n  gap: 0.5rem;\n}\n\n.checkbox-row {\n  flex-direction: row !important;\n  align-items: center;\n  gap: 0.5rem;\n}\n\ntable {\n  width: 100%;\n  border-collapse: collapse;\n  font-size: 0.92rem;\n}\n\nth,\ntd {\n  text-align: left;\n  border-bottom: 1px solid #e2e8f0;\n  padding: 0.6rem 0.35rem;\n  vertical-align: top;\n}\n\n.toolbar {\n  display: flex;\n  justify-content: space-between;\n  align-items: center;\n  gap: 1rem;\n  margin-bottom: 1rem;\n}\n\n.search-input {\n  min-width: 220px;\n}\n\n.muted {\n  color: #64748b;\n  font-size: 0.9rem;\n}\n\n.loading {\n  color: #475569;\n}\n\n.alert {\n  padding: 0.75rem 1rem;\n  border-radius: 0.5rem;\n  margin-bottom: 1rem;\n  display: flex;\n  justify-content: space-between;\n  gap: 1rem;\n}\n\n.alert-success {\n  background: #ecfdf5;\n  color: #065f46;\n}\n\n.alert-error {\n  background: #fef2f2;\n  color: #991b1b;\n}\n\n.alert-info {\n  background: #eff6ff;\n  color: #1e40af;\n}\n\n.tag-list {\n  list-style: none;\n  padding: 0;\n  margin: 0;\n  display: flex;\n  flex-wrap: wrap;\n  gap: 0.5rem;\n}\n\n.tag {\n  background: #e0e7ff;\n  color: #312e81;\n  padding: 0.25rem 0.55rem;\n  border-radius: 999px;\n  font-size: 0.85rem;\n}\n\n.form-grid {\n  display: grid;\n  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));\n  gap: 0.75rem;\n}\n\n.search-form {\n  margin-bottom: 1rem;\n}\n\n.result-list {\n  display: grid;\n  gap: 0.75rem;\n}\n\n.result-card {\n  border: 1px solid #e2e8f0;\n  border-radius: 0.5rem;\n  padding: 0.75rem;\n}\n\n.request-item {\n  border-bottom: 1px solid #e2e8f0;\n  padding: 0.75rem 0;\n}\n\n.request-item:last-child {\n  border-bottom: none;\n}\n\n.badge {\n  display: inline-block;\n  background: #f1f5f9;\n  border-radius: 999px;\n  padding: 0.1rem 0.5rem;\n  font-size: 0.85rem;\n}\n\n.actions {\n  white-space: nowrap;\n}\n\n@media (max-width: 960px) {\n  .app-shell {\n    grid-template-columns: 1fr;\n  }\n\n  .sidebar nav {\n    flex-direction: row;\n    flex-wrap: wrap;\n  }\n\n  .two-column {\n    grid-template-columns: 1fr;\n  }\n}";
document.head.appendChild(style);

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  </React.StrictMode>,
);