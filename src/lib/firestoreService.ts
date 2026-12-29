import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Timestamp,
} from "firebase/firestore";
import type { User } from "firebase/auth";
import { db, handleFirestoreError, OperationType } from "./firebase";
import type {
  AssistantMode,
  ChatMessage,
  RiskLevel,
  SavedConversation,
  ScanHistoryItem,
  ToolId,
  UserProgress,
} from "../types/app";

const VALID_ID = /^[a-zA-Z0-9_\-]+$/;

function clampStringList(list: string[], maxItems: number): string[] {
  const unique = Array.from(new Set(list.filter((item) => typeof item === "string" && item.length > 0 && item.length <= 128)));
  return unique.slice(0, maxItems);
}

function safeDisplayName(name: string | null | undefined, email: string | null | undefined): string {
  const raw = (name || email?.split("@")[0] || "متعلم مدار").trim();
  return raw.slice(0, 80) || "متعلم مدار";
}

function tsToIso(val: unknown): string {
  if (val && typeof val === "object" && "toDate" in val && typeof (val as Timestamp).toDate === "function") {
    return (val as Timestamp).toDate().toISOString();
  }
  return new Date().toISOString();
}

export async function ensureUserProfile(user: User): Promise<UserProgress | null> {
  if (!VALID_ID.test(user.uid)) return null;
  const userPath = `users/${user.uid}`;
  const userRef = doc(db, "users", user.uid);

  let existingSnap;
  try {
    existingSnap = await getDoc(userRef);
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, userPath);
  }

  if (existingSnap.exists()) {
    const data = existingSnap.data();
    return {
      displayName: String(data.displayName || safeDisplayName(user.displayName, user.email)),
      completedLessonIds: Array.isArray(data.completedLessonIds) ? data.completedLessonIds : [],
      completedChecklistIds: Array.isArray(data.completedChecklistIds) ? data.completedChecklistIds : [],
      completedLanguageIds: Array.isArray(data.completedLanguageIds) ? data.completedLanguageIds : [],
    };
  }

  // Writes require email_verified per Firestore rules
  if (!user.emailVerified) {
    return {
      displayName: safeDisplayName(user.displayName, user.email),
      completedLessonIds: [],
      completedChecklistIds: [],
      completedLanguageIds: [],
    };
  }

  const profilePayload = {
    ownerId: user.uid,
    displayName: safeDisplayName(user.displayName, user.email),
    completedLessonIds: [] as string[],
    completedChecklistIds: [] as string[],
    completedLanguageIds: [] as string[],
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(userRef, profilePayload);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, userPath);
  }

  if (user.email) {
    const contactPath = `users/${user.uid}/private/contact`;
    try {
      await setDoc(doc(db, "users", user.uid, "private", "contact"), {
        ownerId: user.uid,
        email: user.email.slice(0, 200),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, contactPath);
    }
  }

  return {
    displayName: profilePayload.displayName,
    completedLessonIds: [],
    completedChecklistIds: [],
    completedLanguageIds: [],
  };
}

export async function updateUserProgress(
  user: User,
  partial: Partial<UserProgress>,
): Promise<void> {
  if (!user.emailVerified || !VALID_ID.test(user.uid)) return;
  const userPath = `users/${user.uid}`;
  const updateData: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (partial.displayName !== undefined) {
    updateData.displayName = partial.displayName.trim().slice(0, 80) || "متعلم مدار";
  }
  if (partial.completedLessonIds !== undefined) {
    updateData.completedLessonIds = clampStringList(partial.completedLessonIds, 100);
  }
  if (partial.completedChecklistIds !== undefined) {
    updateData.completedChecklistIds = clampStringList(partial.completedChecklistIds, 50);
  }
  if (partial.completedLanguageIds !== undefined) {
    updateData.completedLanguageIds = clampStringList(partial.completedLanguageIds, 30);
  }

  try {
    await updateDoc(doc(db, "users", user.uid), updateData);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, userPath);
  }
}

export async function loadUserConversations(user: User): Promise<SavedConversation[]> {
  if (!VALID_ID.test(user.uid)) return [];
  const path = `users/${user.uid}/conversations`;
  try {
    const q = query(
      collection(db, "users", user.uid, "conversations"),
      where("ownerId", "==", user.uid),
      orderBy("updatedAt", "desc"),
      limit(25),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        title: String(data.title || "محادثة جديدة"),
        mode: (data.mode as AssistantMode) || "tutor",
        preview: String(data.preview || ""),
        messages: Array.isArray(data.messages) ? (data.messages as ChatMessage[]) : [],
        updatedAt: tsToIso(data.updatedAt),
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function saveUserConversation(
  user: User,
  conv: { id: string; title: string; mode: AssistantMode; messages: ChatMessage[]; isNew: boolean },
): Promise<void> {
  if (!user.emailVerified || !VALID_ID.test(user.uid) || !VALID_ID.test(conv.id)) return;
  const path = `users/${user.uid}/conversations/${conv.id}`;
  const ref = doc(db, "users", user.uid, "conversations", conv.id);
  const boundedMessages = conv.messages.slice(-24).map((m) => ({
    id: m.id.slice(0, 64),
    role: m.role,
    text: m.text.slice(0, 4000),
    timestamp: m.timestamp.slice(0, 40),
  }));
  const lastMsg = boundedMessages[boundedMessages.length - 1];
  const preview = (lastMsg?.text || "").replace(/\s+/g, " ").trim().slice(0, 240);
  const title = conv.title.trim().slice(0, 120) || "محادثة جديدة";

  try {
    if (conv.isNew) {
      await setDoc(ref, {
        ownerId: user.uid,
        title,
        mode: conv.mode,
        preview,
        messages: boundedMessages,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        title,
        mode: conv.mode,
        preview,
        messages: boundedMessages,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, conv.isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteUserConversation(user: User, convId: string): Promise<void> {
  if (!user.emailVerified || !VALID_ID.test(user.uid) || !VALID_ID.test(convId)) return;
  const path = `users/${user.uid}/conversations/${convId}`;
  try {
    await deleteDoc(doc(db, "users", user.uid, "conversations", convId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function loadUserScans(user: User): Promise<ScanHistoryItem[]> {
  if (!VALID_ID.test(user.uid)) return [];
  const path = `users/${user.uid}/scans`;
  try {
    const q = query(
      collection(db, "users", user.uid, "scans"),
      where("ownerId", "==", user.uid),
      orderBy("createdAt", "desc"),
      limit(30),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        toolId: (data.toolId as ToolId) || "password",
        toolName: String(data.toolName || "فحص"),
        summary: String(data.summary || ""),
        riskLevel: (data.riskLevel as RiskLevel) || "low",
        timestamp: tsToIso(data.createdAt),
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function addUserScan(
  user: User,
  item: Omit<ScanHistoryItem, "id" | "timestamp">,
): Promise<string | null> {
  if (!user.emailVerified || !VALID_ID.test(user.uid)) return null;
  const scanId = `scan_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const path = `users/${user.uid}/scans/${scanId}`;
  try {
    await setDoc(doc(db, "users", user.uid, "scans", scanId), {
      ownerId: user.uid,
      toolId: item.toolId.slice(0, 40),
      toolName: item.toolName.trim().slice(0, 80),
      summary: item.summary.trim().slice(0, 240),
      riskLevel: item.riskLevel,
      createdAt: serverTimestamp(),
    });
    return scanId;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}
