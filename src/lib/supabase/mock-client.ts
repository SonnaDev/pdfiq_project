class MockSupabaseQueryBuilder {
  private table: string;
  private filters: Record<string, any> = {};
  private orderByField: string = '';
  private orderAscending: boolean = true;
  private isSingle: boolean = false;

  private operation: 'select' | 'insert' | 'update' | 'delete' = 'select';
  private operationValues: any = null;

  constructor(table: string) {
    this.table = table;
  }

  private getData() {
    if (typeof window === 'undefined') return [];
    const val = localStorage.getItem(`mock_db_${this.table}`);
    return val ? JSON.parse(val) : [];
  }

  private saveData(data: any[]) {
    if (typeof window === 'undefined') return;
    localStorage.setItem(`mock_db_${this.table}`, JSON.stringify(data));
  }

  select(columns?: string, options?: { count?: string; head?: boolean }) {
    if (options?.count === 'exact' && options?.head) {
      const data = this.getData();
      return Promise.resolve({ data: null, count: data.length, error: null });
    }
    return this;
  }

  eq(column: string, value: any) {
    this.filters[column] = value;
    return this;
  }

  order(column: string, options?: { ascending?: boolean }) {
    this.orderByField = column;
    this.orderAscending = options?.ascending !== false;
    return this;
  }

  single() {
    this.isSingle = true;
    return this;
  }

  // Execution method that triggers when awaited
  then(onfulfilled?: (value: any) => any) {
    let result: any = null;
    let data = this.getData();

    if (this.operation === 'insert') {
      const rowsToInsert = Array.isArray(this.operationValues) ? this.operationValues : [this.operationValues];
      const insertedRows = rowsToInsert.map(row => ({
        id: crypto.randomUUID(),
        created_at: new Date().toISOString(),
        ...row
      }));
      this.saveData([...insertedRows, ...data]);
      result = Array.isArray(this.operationValues) ? insertedRows : insertedRows[0];

    } else if (this.operation === 'update') {
      let updatedRows: any[] = [];
      data = data.map((row: any) => {
        const matches = Object.entries(this.filters).every(([col, val]) => String(row[col]) === String(val));
        if (matches) {
          const updated = { ...row, ...this.operationValues, updated_at: new Date().toISOString() };
          updatedRows.push(updated);
          return updated;
        }
        return row;
      });
      this.saveData(data);
      result = this.isSingle ? (updatedRows[0] || null) : updatedRows;

    } else if (this.operation === 'delete') {
      const deletedRows: any[] = [];
      data = data.filter((row: any) => {
        const matches = Object.entries(this.filters).every(([col, val]) => String(row[col]) === String(val));
        if (matches) {
          deletedRows.push(row);
          return false;
        }
        return true;
      });
      this.saveData(data);
      result = deletedRows;

    } else {
      // 'select'
      // Apply filters
      Object.entries(this.filters).forEach(([col, val]) => {
        data = data.filter((row: any) => String(row[col]) === String(val));
      });

      // Apply sorting
      if (this.orderByField) {
        data.sort((a: any, b: any) => {
          const valA = a[this.orderByField];
          const valB = b[this.orderByField];
          if (valA < valB) return this.orderAscending ? -1 : 1;
          if (valA > valB) return this.orderAscending ? 1 : -1;
          return 0;
        });
      }

      result = data;
      if (this.isSingle) {
        result = data.length > 0 ? data[0] : null;
      }
    }

    const response = { data: result, error: null, count: Array.isArray(result) ? result.length : (result ? 1 : 0) };
    return Promise.resolve(onfulfilled ? onfulfilled(response) : response);
  }

  insert(values: any) {
    this.operation = 'insert';
    this.operationValues = values;
    return this;
  }

  update(values: any) {
    this.operation = 'update';
    this.operationValues = values;
    return this;
  }

  delete() {
    this.operation = 'delete';
    return this;
  }
}

class MockAuth {
  private getUserData() {
    if (typeof window === 'undefined') return null;
    const session = localStorage.getItem('mock_session');
    return session ? JSON.parse(session) : null;
  }

  async getUser() {
    const user = this.getUserData();
    return { data: { user }, error: null };
  }

  async signUp({ email }: any) {
    const user = {
      id: crypto.randomUUID(),
      email: email.toLowerCase(),
      user_metadata: {},
      created_at: new Date().toISOString(),
    };
    if (typeof window !== 'undefined') {
      localStorage.setItem('mock_session', JSON.stringify(user));
      
      // Initialize profile
      const profilesStr = localStorage.getItem('mock_db_profiles') || '[]';
      const profiles = JSON.parse(profilesStr);
      profiles.push({
        id: user.id,
        email: user.email,
        full_name: email.split('@')[0],
        subscription_status: 'free',
        created_at: new Date().toISOString(),
      });
      localStorage.setItem('mock_db_profiles', JSON.stringify(profiles));
    }
    return { data: { user }, error: null };
  }

  async signInWithPassword({ email }: any) {
    const user = {
      id: crypto.randomUUID(),
      email: email.toLowerCase(),
      user_metadata: {},
      created_at: new Date().toISOString(),
    };
    if (typeof window !== 'undefined') {
      localStorage.setItem('mock_session', JSON.stringify(user));
    }
    return { data: { user }, error: null };
  }

  async signOut() {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('mock_session');
    }
    return { error: null };
  }
}

const dbName = "pdfiq_mock_db";
const storeName = "files";
const objectUrlCache = new Map<string, string>();

function getDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined') {
      reject(new Error("IndexedDB is not available on server-side"));
      return;
    }
    const request = indexedDB.open(dbName, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(storeName)) {
        db.createObjectStore(storeName);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function saveMockFile(path: string, file: File): Promise<void> {
  if (typeof window === 'undefined') return;
  const db = await getDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(storeName, "readwrite");
    const store = transaction.objectStore(storeName);
    const request = store.put(file, path);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

async function getMockFile(path: string): Promise<File | null> {
  if (typeof window === 'undefined') return null;
  const db = await getDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(storeName, "readonly");
    const store = transaction.objectStore(storeName);
    const request = store.get(path);
    request.onsuccess = () => resolve(request.result || null);
    request.onerror = () => reject(request.error);
  });
}

async function deleteMockFile(path: string): Promise<void> {
  if (typeof window === 'undefined') return;
  const db = await getDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(storeName, "readwrite");
    const store = transaction.objectStore(storeName);
    const request = store.delete(path);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

async function clearMockFiles(): Promise<void> {
  if (typeof window === 'undefined') return;
  const db = await getDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(storeName, "readwrite");
    const store = transaction.objectStore(storeName);
    const request = store.clear();
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

class MockStorage {
  from(bucket: string) {
    return {
      async upload(path: string, file: File) {
        try {
          await saveMockFile(path, file);
          const objectUrl = URL.createObjectURL(file);
          objectUrlCache.set(path, objectUrl);
        } catch (err) {
          console.error("Failed to save mock file to IndexedDB:", err);
        }
        return { data: { path }, error: null };
      },
      async remove(paths: string[]) {
        if (typeof window !== 'undefined') {
          for (const path of paths) {
            try {
              await deleteMockFile(path);
              objectUrlCache.delete(path);
            } catch (err) {
              console.error("Failed to delete mock file:", err);
            }
          }
        }
        return { data: null, error: null };
      },
      getPublicUrl(path: string) {
        const cachedUrl = objectUrlCache.get(path);
        return { data: { publicUrl: cachedUrl || 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf-test.pdf' } };
      },
      async download(path: string) {
        try {
          const file = await getMockFile(path);
          if (file) {
            return { data: file, error: null };
          }
        } catch (err) {
          console.error("Failed to download mock file:", err);
        }
        return { data: new Blob(['dummy pdf data'], { type: 'application/pdf' }), error: null };
      }
    };
  }
}

export function createMockClient() {
  return {
    auth: new MockAuth(),
    storage: new MockStorage(),
    from(tableName: string) {
      return new MockSupabaseQueryBuilder(tableName);
    },
    async getMockFileUrl(storagePath: string): Promise<string | null> {
      try {
        const file = await getMockFile(storagePath);
        if (file) {
          return URL.createObjectURL(file);
        }
      } catch (err) {
        console.error("Failed to read mock file from IndexedDB:", err);
      }
      return null;
    },
    async clearMockStorage(): Promise<void> {
      try {
        await clearMockFiles();
        objectUrlCache.clear();
      } catch (err) {
        console.error("Failed to clear mock IndexedDB storage:", err);
      }
    }
  } as any;
}

