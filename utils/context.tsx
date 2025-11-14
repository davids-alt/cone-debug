import React, { createContext, useContext, useEffect, useState } from 'react';
import { useAuth as useClerkAuth, useUser as useClerkUser } from '@clerk/clerk-expo';
import { supabase } from '@/services/supabase';
import { UserProfile } from '@/types';

interface AuthContextType {
  user: UserProfile | null;
  isLoading: boolean;
  signOut: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isLoaded, isSignedIn, signOut: clerkSignOut } = useClerkAuth();
  const { user: clerkUser } = useClerkUser();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    const syncProfile = async () => {
      if (!isLoaded) return;

      if (!isSignedIn || !clerkUser?.id) {
        if (isMounted) {
          setUser(null);
          setIsLoading(false);
        }
        return;
      }

      try {
        setIsLoading(true);
        const profile = await fetchOrCreateProfile(clerkUser);
        if (isMounted) {
          setUser(profile);
        }
      } catch (error) {
        if (isMounted) {
          console.error('Auth sync error:', error);
          setUser(null);
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    syncProfile();

    return () => {
      isMounted = false;
    };
  }, [isLoaded, isSignedIn, clerkUser?.id]);

  const fetchOrCreateProfile = async (currentUser: NonNullable<typeof clerkUser>) => {
    const { data, error } = await supabase
      .from('user_profiles')
      .select('*')
      .eq('clerk_user_id', currentUser.id)
      .maybeSingle();

    if (error) {
      throw error;
    }

    if (data) {
      return data as UserProfile;
    }

    const fullName =
      currentUser.fullName ||
      [currentUser.firstName, currentUser.lastName].filter(Boolean).join(' ') ||
      currentUser.primaryEmailAddress?.emailAddress ||
      'Cliente';

    const { data: inserted, error: upsertError } = await supabase
      .from('user_profiles')
      .upsert(
        {
          clerk_user_id: currentUser.id,
          full_name: fullName,
          email: currentUser.primaryEmailAddress?.emailAddress ?? null,
          phone_number: currentUser.primaryPhoneNumber?.phoneNumber ?? '—',
          user_type: 'customer',
          language_preference: 'pt',
        },
        { onConflict: 'clerk_user_id' }
      )
      .select('*')
      .maybeSingle();

    if (upsertError) {
      throw upsertError;
    }

    return inserted as UserProfile | null;
  };

  const signOut = async () => {
    await clerkSignOut();
    setUser(null);
  };

  const refreshUser = async () => {
    if (!clerkUser?.id) return;
    setIsLoading(true);
    try {
      const profile = await fetchOrCreateProfile(clerkUser);
      setUser(profile);
    } catch (error) {
      console.error('Refresh user error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthContext.Provider value={{ user, isLoading, signOut, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};
