import { useCallback, useEffect, useState } from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  OperationType,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
} from '../firebase';
import {
  INITIAL_GUEST_APPLICATIONS,
  INITIAL_GUEST_ESSAYS,
  INITIAL_GUEST_PLANNER_TASKS,
  INITIAL_GUEST_RECOMMENDERS,
} from '../data/programs';
import type {
  ApplicationPriority,
  ApplicationStatus,
  ChecklistItem,
  CustomProgramFormInput,
  DirectoryProgram,
  EssayDraft,
  EssayStatus,
  PlannerTask,
  PlannerTaskCategory,
  Recommender,
  RecommenderStatus,
  ResearchApplication,
  UserProfile,
} from '../types/tracker';
import {
  buildSuggestedTasksForApplications,
  createApplicationFromProgram,
  generateSafeId,
} from '../utils/trackerLogic';

const PREVIEW_STORAGE_KEY = 'labbara_preview_workspace_v2';

interface PreviewWorkspaceState {
  profile: UserProfile;
  applications: ResearchApplication[];
  essays: EssayDraft[];
  recommenders: Recommender[];
  plannerTasks: PlannerTask[];
}

function isAutostartPreview(): boolean {
  if (typeof window === 'undefined') return false;
  const params = new URLSearchParams(window.location.search);
  return params.get('autostart') === '1';
}

function createInitialPreviewProfile(): UserProfile {
  const nowIso = new Date().toISOString();
  return {
    uid: 'preview-user',
    displayName: 'Amogh Saladi',
    email: 'amogh@student.edu',
    schoolName: 'Westlake Preparatory Academy',
    schoolLevel: 'High School',
    graduationYear: '2027',
    gpa: '4.0',
    location: 'San Jose, CA',
    primaryInterest: 'Computational Biology & AI',
    bio: 'Rising high school senior exploring computational biology, autonomous robotics, and mentored summer research.',
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

function loadPreviewWorkspace(): PreviewWorkspaceState {
  try {
    const raw = window.localStorage.getItem(PREVIEW_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PreviewWorkspaceState>;
      if (
        parsed.profile &&
        Array.isArray(parsed.applications) &&
        Array.isArray(parsed.essays) &&
        Array.isArray(parsed.recommenders) &&
        Array.isArray(parsed.plannerTasks)
      ) {
        return {
          profile: parsed.profile,
          applications: parsed.applications,
          essays: parsed.essays,
          recommenders: parsed.recommenders,
          plannerTasks: parsed.plannerTasks,
        };
      }
    }
  } catch {
    // Fall back to default seeded preview state
  }
  return {
    profile: createInitialPreviewProfile(),
    applications: INITIAL_GUEST_APPLICATIONS,
    essays: INITIAL_GUEST_ESSAYS,
    recommenders: INITIAL_GUEST_RECOMMENDERS,
    plannerTasks: INITIAL_GUEST_PLANNER_TASKS,
  };
}

function savePreviewWorkspace(state: PreviewWorkspaceState): void {
  try {
    window.localStorage.setItem(PREVIEW_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

function normalizeTimestamp(val: unknown): string {
  if (typeof val === 'string') return val;
  if (
    val &&
    typeof val === 'object' &&
    'toDate' in val &&
    typeof (val as { toDate: () => Date }).toDate === 'function'
  ) {
    return (val as { toDate: () => Date }).toDate().toISOString();
  }
  return new Date().toISOString();
}

function clampChecklist(checklist: ChecklistItem[]): ChecklistItem[] {
  return checklist.slice(0, 25).map((item, idx) => {
    const clean: ChecklistItem = {
      id:
        (item.id || `chk-${idx + 1}`).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64) ||
        `chk-${idx + 1}`,
      label: (item.label || 'Requirement').trim().slice(0, 160) || 'Requirement',
      done: Boolean(item.done),
    };
    if (item.category) {
      clean.category = String(item.category).trim().slice(0, 40);
    }
    if (item.dueDate && /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(item.dueDate)) {
      clean.dueDate = item.dueDate;
    }
    return clean;
  });
}

export function useTrackerStore() {
  const [autostartPreview] = useState<boolean>(() => isAutostartPreview());
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);
  const [cloudLoading, setCloudLoading] = useState(false);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);

  const [previewState, setPreviewState] = useState<PreviewWorkspaceState>(() =>
    loadPreviewWorkspace()
  );

  const [cloudApplications, setCloudApplications] = useState<ResearchApplication[]>([]);
  const [cloudEssays, setCloudEssays] = useState<EssayDraft[]>([]);
  const [cloudRecommenders, setCloudRecommenders] = useState<Recommender[]>([]);
  const [cloudPlannerTasks, setCloudPlannerTasks] = useState<PlannerTask[]>([]);

  useEffect(() => {
    if (autostartPreview) {
      savePreviewWorkspace(previewState);
    }
  }, [autostartPreview, previewState]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (nextUser) {
        const profilePath = `users/${nextUser.uid}`;
        try {
          const ref = doc(db, 'users', nextUser.uid);
          const snap = await getDoc(ref);
          if (!snap.exists()) {
            const newProfilePayload = {
              uid: nextUser.uid,
              displayName: (nextUser.displayName || 'Student Researcher').slice(0, 100),
              email: (nextUser.email || 'student@example.com').slice(0, 200),
              schoolName: '',
              schoolLevel: 'High School' as const,
              graduationYear: '2027',
              gpa: '',
              location: '',
              primaryInterest: 'STEM Research',
              bio: '',
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            };
            await setDoc(ref, newProfilePayload);
            setUserProfile({
              uid: nextUser.uid,
              displayName: newProfilePayload.displayName,
              email: newProfilePayload.email,
              schoolName: '',
              schoolLevel: newProfilePayload.schoolLevel,
              graduationYear: newProfilePayload.graduationYear,
              gpa: '',
              location: '',
              primaryInterest: newProfilePayload.primaryInterest,
              bio: '',
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            });
          } else {
            const data = snap.data();
            setUserProfile({
              uid: String(data.uid || nextUser.uid),
              displayName: String(data.displayName || nextUser.displayName || 'Student Researcher'),
              email: String(data.email || nextUser.email || ''),
              schoolName: String(data.schoolName || ''),
              schoolLevel: data.schoolLevel === 'Undergraduate' ? 'Undergraduate' : 'High School',
              graduationYear: String(data.graduationYear || ''),
              gpa: String(data.gpa || ''),
              location: String(data.location || ''),
              primaryInterest: String(data.primaryInterest || ''),
              bio: String(data.bio || ''),
              createdAt: normalizeTimestamp(data.createdAt),
              updatedAt: normalizeTimestamp(data.updatedAt),
            });
          }
        } catch (error) {
          handleFirestoreError(error, OperationType.WRITE, profilePath);
        }
      } else {
        setUserProfile(null);
        setCloudApplications([]);
        setCloudEssays([]);
        setCloudRecommenders([]);
        setCloudPlannerTasks([]);
      }
    });
    return unsubscribe;
  }, []);

  const uid = user?.uid;

  useEffect(() => {
    if (!authReady || !uid) return;
    setCloudLoading(true);

    const appsPath = `users/${uid}/applications`;
    const appsQuery = query(
      collection(db, 'users', uid, 'applications'),
      where('userId', '==', uid),
      limit(100)
    );
    const unsubApps = onSnapshot(
      appsQuery,
      (snapshot) => {
        const list: ResearchApplication[] = snapshot.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            userId: String(data.userId || uid),
            directoryProgramId: data.directoryProgramId ? String(data.directoryProgramId) : undefined,
            programName: String(data.programName || ''),
            institution: String(data.institution || ''),
            field: String(data.field || ''),
            level: (data.level || 'Both') as ResearchApplication['level'],
            format: (data.format || 'Residential') as ResearchApplication['format'],
            location: String(data.location || ''),
            stipendOrCost: String(data.stipendOrCost || ''),
            deadline: String(data.deadline || '2027-02-01'),
            programDates: String(data.programDates || ''),
            status: (data.status || 'Researching') as ApplicationStatus,
            priority: (data.priority || 'Target') as ApplicationPriority,
            targetLabOrPI: String(data.targetLabOrPI || ''),
            officialUrl: String(data.officialUrl || ''),
            notes: String(data.notes || ''),
            checklist: Array.isArray(data.checklist) ? data.checklist : [],
            createdAt: normalizeTimestamp(data.createdAt),
            updatedAt: normalizeTimestamp(data.updatedAt),
          };
        });
        setCloudApplications(list);
        setCloudLoading(false);
      },
      (error) => {
        setCloudLoading(false);
        handleFirestoreError(error, OperationType.LIST, appsPath);
      }
    );

    const essaysPath = `users/${uid}/essays`;
    const essaysQuery = query(
      collection(db, 'users', uid, 'essays'),
      where('userId', '==', uid),
      limit(100)
    );
    const unsubEssays = onSnapshot(
      essaysQuery,
      (snapshot) => {
        const list: EssayDraft[] = snapshot.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            userId: String(data.userId || uid),
            applicationId: String(data.applicationId || ''),
            programName: String(data.programName || ''),
            title: String(data.title || ''),
            prompt: String(data.prompt || ''),
            wordLimit: Number(data.wordLimit || 500),
            draftText: String(data.draftText || ''),
            status: (data.status || 'Not Started') as EssayStatus,
            createdAt: normalizeTimestamp(data.createdAt),
            updatedAt: normalizeTimestamp(data.updatedAt),
          };
        });
        setCloudEssays(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, essaysPath);
      }
    );

    const recsPath = `users/${uid}/recommenders`;
    const recsQuery = query(
      collection(db, 'users', uid, 'recommenders'),
      where('userId', '==', uid),
      limit(100)
    );
    const unsubRecs = onSnapshot(
      recsQuery,
      (snapshot) => {
        const list: Recommender[] = snapshot.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            userId: String(data.userId || uid),
            name: String(data.name || ''),
            role: String(data.role || ''),
            institution: String(data.institution || ''),
            email: String(data.email || ''),
            status: (data.status || 'Not Asked') as RecommenderStatus,
            dueDate: String(data.dueDate || ''),
            notes: String(data.notes || ''),
            linkedApplicationIds: Array.isArray(data.linkedApplicationIds)
              ? data.linkedApplicationIds
              : [],
            createdAt: normalizeTimestamp(data.createdAt),
            updatedAt: normalizeTimestamp(data.updatedAt),
          };
        });
        setCloudRecommenders(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, recsPath);
      }
    );

    const tasksPath = `users/${uid}/plannerTasks`;
    const tasksQuery = query(
      collection(db, 'users', uid, 'plannerTasks'),
      where('userId', '==', uid),
      limit(100)
    );
    const unsubTasks = onSnapshot(
      tasksQuery,
      (snapshot) => {
        const list: PlannerTask[] = snapshot.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            userId: String(data.userId || uid),
            title: String(data.title || ''),
            category: (data.category || 'Application') as PlannerTaskCategory,
            dueDate: String(data.dueDate || ''),
            done: Boolean(data.done),
            applicationId: data.applicationId ? String(data.applicationId) : undefined,
            programName: data.programName ? String(data.programName) : undefined,
            notes: String(data.notes || ''),
            createdAt: normalizeTimestamp(data.createdAt),
            updatedAt: normalizeTimestamp(data.updatedAt),
          };
        });
        setCloudPlannerTasks(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, tasksPath);
      }
    );

    return () => {
      unsubApps();
      unsubEssays();
      unsubRecs();
      unsubTasks();
    };
  }, [authReady, uid]);

  const isAuthenticated = Boolean(uid) || autostartPreview;
  const activeProfile = uid ? userProfile : autostartPreview ? previewState.profile : null;
  const applications = uid
    ? cloudApplications
    : autostartPreview
    ? previewState.applications
    : [];
  const essays = uid ? cloudEssays : autostartPreview ? previewState.essays : [];
  const recommenders = uid
    ? cloudRecommenders
    : autostartPreview
    ? previewState.recommenders
    : [];
  const plannerTasks = uid
    ? cloudPlannerTasks
    : autostartPreview
    ? previewState.plannerTasks
    : [];

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    setSigningIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
      setSyncNotice('Signed in with Google. Your workspace is synced.');
    } catch (error) {
      const code =
        error && typeof error === 'object' && 'code' in error
          ? String((error as { code?: unknown }).code || '')
          : '';
      if (code === 'auth/popup-blocked') {
        try {
          await signInWithRedirect(auth, googleProvider);
          return;
        } catch (redirectError) {
          const msg =
            redirectError instanceof Error
              ? redirectError.message
              : 'Unable to sign in with Google.';
          setAuthError(msg);
          return;
        }
      }
      if (code === 'auth/unauthorized-domain') {
        const host =
          typeof window !== 'undefined' ? window.location.hostname : 'this domain';
        setAuthError(
          `Google Sign-In is blocked on "${host}" because it is not listed in Firebase Authorized Domains yet. Add "${host}" under Firebase Console → Authentication → Settings → Authorized domains.`
        );
        return;
      }
      const message =
        error instanceof Error ? error.message : 'Unable to sign in with Google.';
      setAuthError(message);
    } finally {
      setSigningIn(false);
    }
  }, []);

  const signOutUser = useCallback(async () => {
    setAuthError(null);
    if (uid) {
      await signOut(auth);
    }
    setSyncNotice(null);
  }, [uid]);

  const updateUserProfile = useCallback(
    async (
      patch: Partial<
        Pick<
          UserProfile,
          | 'displayName'
          | 'schoolName'
          | 'schoolLevel'
          | 'graduationYear'
          | 'gpa'
          | 'location'
          | 'primaryInterest'
          | 'bio'
        >
      >
    ) => {
      const cleanPatch = {
        displayName:
          patch.displayName !== undefined
            ? patch.displayName.trim().slice(0, 100) || 'Student Researcher'
            : undefined,
        schoolName:
          patch.schoolName !== undefined
            ? patch.schoolName.trim().slice(0, 140)
            : undefined,
        schoolLevel: patch.schoolLevel,
        graduationYear:
          patch.graduationYear !== undefined
            ? patch.graduationYear.trim().slice(0, 10)
            : undefined,
        gpa:
          patch.gpa !== undefined ? patch.gpa.trim().slice(0, 20) : undefined,
        location:
          patch.location !== undefined
            ? patch.location.trim().slice(0, 120)
            : undefined,
        primaryInterest:
          patch.primaryInterest !== undefined
            ? patch.primaryInterest.trim().slice(0, 100)
            : undefined,
        bio:
          patch.bio !== undefined ? patch.bio.trim().slice(0, 1000) : undefined,
      };

      const filteredPatch: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(cleanPatch)) {
        if (v !== undefined) filteredPatch[k] = v;
      }

      if (uid) {
        const path = `users/${uid}`;
        try {
          await updateDoc(doc(db, 'users', uid), {
            ...filteredPatch,
            updatedAt: serverTimestamp(),
          });
          setUserProfile((prev) =>
            prev
              ? {
                  ...prev,
                  ...filteredPatch,
                  updatedAt: new Date().toISOString(),
                }
              : prev
          );
          setSyncNotice('Profile details saved.');
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, path);
        }
      } else if (autostartPreview) {
        const nowIso = new Date().toISOString();
        setPreviewState((prev) => ({
          ...prev,
          profile: {
            ...prev.profile,
            ...filteredPatch,
            updatedAt: nowIso,
          },
        }));
        setSyncNotice('Profile details saved.');
      }
    },
    [uid, autostartPreview]
  );

  const writeApplicationToCloud = useCallback(
    async (targetUid: string, app: ResearchApplication) => {
      const path = `users/${targetUid}/applications/${app.id}`;
      try {
        const payload: Record<string, unknown> = {
          id: app.id,
          userId: targetUid,
          programName: app.programName.slice(0, 140),
          institution: app.institution.slice(0, 140),
          field: app.field.slice(0, 80),
          level: app.level,
          format: app.format,
          location: app.location.slice(0, 120),
          stipendOrCost: app.stipendOrCost.slice(0, 100),
          deadline: app.deadline,
          programDates: app.programDates.slice(0, 80),
          status: app.status,
          priority: app.priority,
          targetLabOrPI: app.targetLabOrPI.slice(0, 140),
          officialUrl: app.officialUrl.slice(0, 300),
          notes: app.notes.slice(0, 2500),
          checklist: clampChecklist(app.checklist),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        if (app.directoryProgramId) {
          payload.directoryProgramId = app.directoryProgramId.slice(0, 128);
        }
        await setDoc(doc(db, 'users', targetUid, 'applications', app.id), payload);
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }
    },
    []
  );

  const writeEssayToCloud = useCallback(
    async (targetUid: string, essay: EssayDraft) => {
      const path = `users/${targetUid}/essays/${essay.id}`;
      try {
        const safeLimit = Math.min(5000, Math.max(50, Math.round(essay.wordLimit || 500)));
        await setDoc(doc(db, 'users', targetUid, 'essays', essay.id), {
          id: essay.id,
          userId: targetUid,
          applicationId: essay.applicationId,
          programName: essay.programName.slice(0, 140),
          title: essay.title.slice(0, 160),
          prompt: essay.prompt.slice(0, 1000),
          wordLimit: safeLimit,
          draftText: essay.draftText.slice(0, 12000),
          status: essay.status,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }
    },
    []
  );

  const writePlannerTaskToCloud = useCallback(
    async (targetUid: string, task: PlannerTask) => {
      const path = `users/${targetUid}/plannerTasks/${task.id}`;
      try {
        const payload: Record<string, unknown> = {
          id: task.id,
          userId: targetUid,
          title: task.title.slice(0, 160),
          category: task.category,
          dueDate: task.dueDate,
          done: Boolean(task.done),
          notes: task.notes.slice(0, 500),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        if (task.applicationId) {
          payload.applicationId = task.applicationId.slice(0, 128);
        }
        if (task.programName) {
          payload.programName = task.programName.slice(0, 140);
        }
        await setDoc(doc(db, 'users', targetUid, 'plannerTasks', task.id), payload);
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }
    },
    []
  );

  const trackDirectoryProgram = useCallback(
    async (program: DirectoryProgram) => {
      const alreadyTracked = applications.some(
        (a) => a.directoryProgramId === program.id
      );
      if (alreadyTracked) return null;

      const ownerId = uid || 'preview-user';
      const { application, essays: createdEssays } = createApplicationFromProgram(
        program,
        ownerId
      );

      if (uid) {
        await writeApplicationToCloud(uid, application);
        for (const essay of createdEssays) {
          await writeEssayToCloud(uid, essay);
        }
      } else if (autostartPreview) {
        setPreviewState((prev) => ({
          ...prev,
          applications: [application, ...prev.applications],
          essays: [...createdEssays, ...prev.essays],
        }));
      }
      setSyncNotice(`Added "${program.shortName}" to your applications.`);
      return application;
    },
    [applications, uid, autostartPreview, writeApplicationToCloud, writeEssayToCloud]
  );

  const addCustomApplication = useCallback(
    async (input: CustomProgramFormInput, checklistItems: ChecklistItem[]) => {
      const ownerId = uid || 'preview-user';
      const nowIso = new Date().toISOString();
      const appId = generateSafeId('app');

      const newApp: ResearchApplication = {
        id: appId,
        userId: ownerId,
        programName: input.programName.trim().slice(0, 140),
        institution: input.institution.trim().slice(0, 140),
        field: input.field.trim().slice(0, 80),
        level: input.level,
        format: input.format,
        location: input.location.trim().slice(0, 120),
        stipendOrCost: input.stipendOrCost.trim().slice(0, 100),
        deadline: input.deadline.trim(),
        programDates: input.programDates.trim().slice(0, 80),
        status: 'Researching',
        priority: input.priority,
        targetLabOrPI: input.targetLabOrPI.trim().slice(0, 140),
        officialUrl: input.officialUrl.trim().slice(0, 300),
        notes: input.notes.trim().slice(0, 2500),
        checklist: clampChecklist(checklistItems),
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      if (uid) {
        await writeApplicationToCloud(uid, newApp);
      } else if (autostartPreview) {
        setPreviewState((prev) => ({
          ...prev,
          applications: [newApp, ...prev.applications],
        }));
      }
      setSyncNotice(`Saved "${newApp.programName}" to your applications.`);
      return newApp;
    },
    [uid, autostartPreview, writeApplicationToCloud]
  );

  const updateApplicationStatus = useCallback(
    async (
      appId: string,
      status: ApplicationStatus,
      priority?: ApplicationPriority
    ) => {
      const existingApp = applications.find((a) => a.id === appId);
      if (!existingApp) return;
      const nextPriority = priority || existingApp.priority;

      if (uid) {
        const path = `users/${uid}/applications/${appId}`;
        try {
          await updateDoc(doc(db, 'users', uid, 'applications', appId), {
            status,
            priority: nextPriority,
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, path);
        }
      } else if (autostartPreview) {
        const nowIso = new Date().toISOString();
        setPreviewState((prev) => ({
          ...prev,
          applications: prev.applications.map((a) =>
            a.id === appId
              ? { ...a, status, priority: nextPriority, updatedAt: nowIso }
              : a
          ),
        }));
      }
    },
    [applications, uid, autostartPreview]
  );

  const updateApplicationChecklist = useCallback(
    async (appId: string, nextChecklist: ChecklistItem[]) => {
      const clamped = clampChecklist(nextChecklist);
      if (uid) {
        const path = `users/${uid}/applications/${appId}`;
        try {
          await updateDoc(doc(db, 'users', uid, 'applications', appId), {
            checklist: clamped,
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, path);
        }
      } else if (autostartPreview) {
        const nowIso = new Date().toISOString();
        setPreviewState((prev) => ({
          ...prev,
          applications: prev.applications.map((a) =>
            a.id === appId ? { ...a, checklist: clamped, updatedAt: nowIso } : a
          ),
        }));
      }
    },
    [uid, autostartPreview]
  );

  const toggleChecklistItem = useCallback(
    async (appId: string, checklistItemId: string) => {
      const app = applications.find((a) => a.id === appId);
      if (!app) return;
      const next = app.checklist.map((item) =>
        item.id === checklistItemId ? { ...item, done: !item.done } : item
      );
      await updateApplicationChecklist(appId, next);
    },
    [applications, updateApplicationChecklist]
  );

  const updateApplicationDetails = useCallback(
    async (
      appId: string,
      patch: Partial<
        Pick<
          ResearchApplication,
          | 'programName'
          | 'institution'
          | 'field'
          | 'level'
          | 'format'
          | 'location'
          | 'stipendOrCost'
          | 'deadline'
          | 'programDates'
          | 'targetLabOrPI'
          | 'officialUrl'
          | 'notes'
          | 'status'
          | 'priority'
        >
      >
    ) => {
      const cleanPatch: Record<string, unknown> = {};
      if (patch.programName !== undefined) cleanPatch.programName = patch.programName.trim().slice(0, 140);
      if (patch.institution !== undefined) cleanPatch.institution = patch.institution.trim().slice(0, 140);
      if (patch.field !== undefined) cleanPatch.field = patch.field.trim().slice(0, 80);
      if (patch.level !== undefined) cleanPatch.level = patch.level;
      if (patch.format !== undefined) cleanPatch.format = patch.format;
      if (patch.location !== undefined) cleanPatch.location = patch.location.trim().slice(0, 120);
      if (patch.stipendOrCost !== undefined) cleanPatch.stipendOrCost = patch.stipendOrCost.trim().slice(0, 100);
      if (patch.deadline !== undefined) cleanPatch.deadline = patch.deadline;
      if (patch.programDates !== undefined) cleanPatch.programDates = patch.programDates.trim().slice(0, 80);
      if (patch.targetLabOrPI !== undefined) cleanPatch.targetLabOrPI = patch.targetLabOrPI.trim().slice(0, 140);
      if (patch.officialUrl !== undefined) cleanPatch.officialUrl = patch.officialUrl.trim().slice(0, 300);
      if (patch.notes !== undefined) cleanPatch.notes = patch.notes.slice(0, 2500);
      if (patch.status !== undefined) cleanPatch.status = patch.status;
      if (patch.priority !== undefined) cleanPatch.priority = patch.priority;

      if (uid) {
        const path = `users/${uid}/applications/${appId}`;
        try {
          await updateDoc(doc(db, 'users', uid, 'applications', appId), {
            ...cleanPatch,
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, path);
        }
      } else if (autostartPreview) {
        const nowIso = new Date().toISOString();
        setPreviewState((prev) => ({
          ...prev,
          applications: prev.applications.map((a) =>
            a.id === appId ? { ...a, ...cleanPatch, updatedAt: nowIso } : a
          ),
        }));
      }
    },
    [uid, autostartPreview]
  );

  const deleteApplication = useCallback(
    async (appId: string) => {
      if (uid) {
        const path = `users/${uid}/applications/${appId}`;
        try {
          const linkedEssays = essays.filter((e) => e.applicationId === appId);
          for (const e of linkedEssays) {
            await deleteDoc(doc(db, 'users', uid, 'essays', e.id));
          }
          await deleteDoc(doc(db, 'users', uid, 'applications', appId));
        } catch (error) {
          handleFirestoreError(error, OperationType.DELETE, path);
        }
      } else if (autostartPreview) {
        setPreviewState((prev) => ({
          ...prev,
          applications: prev.applications.filter((a) => a.id !== appId),
          essays: prev.essays.filter((e) => e.applicationId !== appId),
        }));
      }
      setSyncNotice('Removed program from your applications.');
    },
    [essays, uid, autostartPreview]
  );

  const addEssayDraft = useCallback(
    async (input: {
      applicationId: string;
      programName: string;
      title: string;
      prompt: string;
      wordLimit: number;
    }) => {
      const ownerId = uid || 'preview-user';
      const nowIso = new Date().toISOString();
      const essay: EssayDraft = {
        id: generateSafeId('essay'),
        userId: ownerId,
        applicationId: input.applicationId,
        programName: input.programName.slice(0, 140),
        title: input.title.trim().slice(0, 160),
        prompt: input.prompt.trim().slice(0, 1000),
        wordLimit: Math.min(5000, Math.max(50, Math.round(input.wordLimit || 500))),
        draftText: '',
        status: 'Not Started',
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      if (uid) {
        await writeEssayToCloud(uid, essay);
      } else if (autostartPreview) {
        setPreviewState((prev) => ({
          ...prev,
          essays: [essay, ...prev.essays],
        }));
      }
      return essay;
    },
    [uid, autostartPreview, writeEssayToCloud]
  );

  const updateEssayDraft = useCallback(
    async (
      essayId: string,
      patch: Partial<Pick<EssayDraft, 'title' | 'prompt' | 'wordLimit' | 'draftText' | 'status'>>
    ) => {
      const cleanPatch: Record<string, unknown> = {};
      if (patch.title !== undefined) cleanPatch.title = patch.title.trim().slice(0, 160) || 'Untitled Essay';
      if (patch.prompt !== undefined) cleanPatch.prompt = patch.prompt.slice(0, 1000);
      if (patch.wordLimit !== undefined) {
        cleanPatch.wordLimit = Math.min(5000, Math.max(50, Math.round(patch.wordLimit)));
      }
      if (patch.draftText !== undefined) cleanPatch.draftText = patch.draftText.slice(0, 12000);
      if (patch.status !== undefined) cleanPatch.status = patch.status;

      if (uid) {
        const path = `users/${uid}/essays/${essayId}`;
        try {
          await updateDoc(doc(db, 'users', uid, 'essays', essayId), {
            ...cleanPatch,
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, path);
        }
      } else if (autostartPreview) {
        const nowIso = new Date().toISOString();
        setPreviewState((prev) => ({
          ...prev,
          essays: prev.essays.map((e) =>
            e.id === essayId ? { ...e, ...cleanPatch, updatedAt: nowIso } : e
          ),
        }));
      }
    },
    [uid, autostartPreview]
  );

  const deleteEssayDraft = useCallback(
    async (essayId: string) => {
      if (uid) {
        const path = `users/${uid}/essays/${essayId}`;
        try {
          await deleteDoc(doc(db, 'users', uid, 'essays', essayId));
        } catch (error) {
          handleFirestoreError(error, OperationType.DELETE, path);
        }
      } else if (autostartPreview) {
        setPreviewState((prev) => ({
          ...prev,
          essays: prev.essays.filter((e) => e.id !== essayId),
        }));
      }
    },
    [uid, autostartPreview]
  );

  const addRecommender = useCallback(
    async (input: {
      name: string;
      role: string;
      institution: string;
      email: string;
      dueDate: string;
      notes: string;
      linkedApplicationIds: string[];
    }) => {
      const ownerId = uid || 'preview-user';
      const nowIso = new Date().toISOString();
      const rec: Recommender = {
        id: generateSafeId('rec'),
        userId: ownerId,
        name: input.name.trim().slice(0, 120),
        role: input.role.trim().slice(0, 120),
        institution: input.institution.trim().slice(0, 140),
        email: input.email.trim().slice(0, 200),
        status: 'Not Asked',
        dueDate: input.dueDate.trim().slice(0, 10),
        notes: input.notes.trim().slice(0, 1000),
        linkedApplicationIds: input.linkedApplicationIds.slice(0, 25),
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      if (uid) {
        const path = `users/${uid}/recommenders/${rec.id}`;
        try {
          await setDoc(doc(db, 'users', uid, 'recommenders', rec.id), {
            ...rec,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, path);
        }
      } else if (autostartPreview) {
        setPreviewState((prev) => ({
          ...prev,
          recommenders: [rec, ...prev.recommenders],
        }));
      }
      setSyncNotice(`Added recommender "${rec.name}".`);
      return rec;
    },
    [uid, autostartPreview]
  );

  const updateRecommender = useCallback(
    async (
      recId: string,
      patch: Partial<
        Pick<
          Recommender,
          'name' | 'role' | 'institution' | 'email' | 'status' | 'dueDate' | 'notes' | 'linkedApplicationIds'
        >
      >
    ) => {
      const cleanPatch: Record<string, unknown> = {};
      if (patch.name !== undefined) cleanPatch.name = patch.name.trim().slice(0, 120) || 'Recommender';
      if (patch.role !== undefined) cleanPatch.role = patch.role.trim().slice(0, 120) || 'Mentor';
      if (patch.institution !== undefined) cleanPatch.institution = patch.institution.trim().slice(0, 140);
      if (patch.email !== undefined) cleanPatch.email = patch.email.trim().slice(0, 200);
      if (patch.status !== undefined) cleanPatch.status = patch.status;
      if (patch.dueDate !== undefined) cleanPatch.dueDate = patch.dueDate.slice(0, 10);
      if (patch.notes !== undefined) cleanPatch.notes = patch.notes.slice(0, 1000);
      if (patch.linkedApplicationIds !== undefined) {
        cleanPatch.linkedApplicationIds = patch.linkedApplicationIds.slice(0, 25);
      }

      if (uid) {
        const path = `users/${uid}/recommenders/${recId}`;
        try {
          await updateDoc(doc(db, 'users', uid, 'recommenders', recId), {
            ...cleanPatch,
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, path);
        }
      } else if (autostartPreview) {
        const nowIso = new Date().toISOString();
        setPreviewState((prev) => ({
          ...prev,
          recommenders: prev.recommenders.map((r) =>
            r.id === recId ? { ...r, ...cleanPatch, updatedAt: nowIso } : r
          ),
        }));
      }
    },
    [uid, autostartPreview]
  );

  const deleteRecommender = useCallback(
    async (recId: string) => {
      if (uid) {
        const path = `users/${uid}/recommenders/${recId}`;
        try {
          await deleteDoc(doc(db, 'users', uid, 'recommenders', recId));
        } catch (error) {
          handleFirestoreError(error, OperationType.DELETE, path);
        }
      } else if (autostartPreview) {
        setPreviewState((prev) => ({
          ...prev,
          recommenders: prev.recommenders.filter((r) => r.id !== recId),
        }));
      }
    },
    [uid, autostartPreview]
  );

  const addPlannerTask = useCallback(
    async (input: {
      title: string;
      category: PlannerTaskCategory;
      dueDate: string;
      applicationId?: string;
      programName?: string;
      notes?: string;
    }) => {
      const ownerId = uid || 'preview-user';
      const nowIso = new Date().toISOString();
      const task: PlannerTask = {
        id: generateSafeId('pt'),
        userId: ownerId,
        title: input.title.trim().slice(0, 160),
        category: input.category,
        dueDate: input.dueDate.trim().slice(0, 10),
        done: false,
        applicationId: input.applicationId || undefined,
        programName: input.programName?.slice(0, 140) || undefined,
        notes: (input.notes || '').trim().slice(0, 500),
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      if (uid) {
        await writePlannerTaskToCloud(uid, task);
      } else if (autostartPreview) {
        setPreviewState((prev) => ({
          ...prev,
          plannerTasks: [...prev.plannerTasks, task],
        }));
      }
      setSyncNotice(`Added "${task.title}" to Planner.`);
      return task;
    },
    [uid, autostartPreview, writePlannerTaskToCloud]
  );

  const togglePlannerTask = useCallback(
    async (taskId: string) => {
      const target = plannerTasks.find((t) => t.id === taskId);
      if (!target) return;
      const nextDone = !target.done;

      if (uid) {
        const path = `users/${uid}/plannerTasks/${taskId}`;
        try {
          await updateDoc(doc(db, 'users', uid, 'plannerTasks', taskId), {
            done: nextDone,
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, path);
        }
      } else if (autostartPreview) {
        const nowIso = new Date().toISOString();
        setPreviewState((prev) => ({
          ...prev,
          plannerTasks: prev.plannerTasks.map((t) =>
            t.id === taskId ? { ...t, done: nextDone, updatedAt: nowIso } : t
          ),
        }));
      }
    },
    [plannerTasks, uid, autostartPreview]
  );

  const deletePlannerTask = useCallback(
    async (taskId: string) => {
      if (uid) {
        const path = `users/${uid}/plannerTasks/${taskId}`;
        try {
          await deleteDoc(doc(db, 'users', uid, 'plannerTasks', taskId));
        } catch (error) {
          handleFirestoreError(error, OperationType.DELETE, path);
        }
      } else if (autostartPreview) {
        setPreviewState((prev) => ({
          ...prev,
          plannerTasks: prev.plannerTasks.filter((t) => t.id !== taskId),
        }));
      }
    },
    [uid, autostartPreview]
  );

  const addSuggestedPlannerTasks = useCallback(async () => {
    const suggestions = buildSuggestedTasksForApplications(
      applications,
      plannerTasks
    );
    if (suggestions.length === 0) {
      setSyncNotice('All recommended milestone tasks are already on your Planner.');
      return 0;
    }

    const ownerId = uid || 'preview-user';
    const nowIso = new Date().toISOString();
    const created: PlannerTask[] = suggestions.map((s) => ({
      id: generateSafeId('pt'),
      userId: ownerId,
      title: s.title,
      category: s.category,
      dueDate: s.dueDate,
      done: false,
      applicationId: s.applicationId,
      programName: s.programName,
      notes: s.notes,
      createdAt: nowIso,
      updatedAt: nowIso,
    }));

    if (uid) {
      for (const task of created) {
        await writePlannerTaskToCloud(uid, task);
      }
    } else if (autostartPreview) {
      setPreviewState((prev) => ({
        ...prev,
        plannerTasks: [...prev.plannerTasks, ...created],
      }));
    }
    setSyncNotice(`Added ${created.length} suggested prep milestones to your Planner.`);
    return created.length;
  }, [applications, plannerTasks, uid, autostartPreview, writePlannerTaskToCloud]);

  return {
    authReady,
    signingIn,
    user,
    userProfile: activeProfile,
    isAuthenticated,
    autostartPreview,
    authError,
    cloudLoading,
    syncNotice,
    clearSyncNotice: () => {
      setSyncNotice(null);
      setAuthError(null);
    },
    applications,
    essays,
    recommenders,
    plannerTasks,
    signInWithGoogle,
    signOutUser,
    updateUserProfile,
    trackDirectoryProgram,
    addCustomApplication,
    updateApplicationStatus,
    updateApplicationChecklist,
    toggleChecklistItem,
    updateApplicationDetails,
    deleteApplication,
    addEssayDraft,
    updateEssayDraft,
    deleteEssayDraft,
    addRecommender,
    updateRecommender,
    deleteRecommender,
    addPlannerTask,
    togglePlannerTask,
    deletePlannerTask,
    addSuggestedPlannerTasks,
  };
}
