import React, { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { auth, testFirestoreConnection } from './config';

export interface FirebaseContextValue {
  user: User | null;
  authReady: boolean;
  firestoreOnline: boolean;
}

const FirebaseContext = createContext<FirebaseContextValue>({
  user: null,
  authReady: false,
  firestoreOnline: true,
});

export const FirebaseProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [firestoreOnline, setFirestoreOnline] = useState<boolean>(true);

  useEffect(() => {
    void testFirestoreConnection().then((ok) => setFirestoreOnline(ok));
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  return (
    <FirebaseContext.Provider value={{ user, authReady, firestoreOnline }}>
      {children}
    </FirebaseContext.Provider>
  );
};

export function useFirebase(): FirebaseContextValue {
  return useContext(FirebaseContext);
}
