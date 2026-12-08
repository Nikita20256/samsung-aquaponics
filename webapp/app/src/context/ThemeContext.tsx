import { createContext, useCallback, useContext, useEffect, useRef, useState, type Dispatch, type ReactNode, type SetStateAction } from 'react';
import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

type ThemeValue={dark:boolean;setDark:Dispatch<SetStateAction<boolean>>};
const ThemeContext=createContext<ThemeValue|null>(null);
const preferenceKey='fish-greens-appearance';

function initialTheme() {
  // The launch artwork needs the saved palette on its first render.
  try {
    return (Platform.OS==='web'?globalThis.localStorage.getItem(preferenceKey):SecureStore.getItem(preferenceKey))==='dark';
  } catch {return false;}
}

export function ThemeProvider({children}:{children:ReactNode}) {
  const [dark,setDarkState]=useState(initialTheme);
  const [restored,setRestored]=useState(false);
  const changed=useRef(false);
  useEffect(()=>{
    let active=true;
    const read=async()=>{
      try {
        const value=Platform.OS==='web'?globalThis.localStorage.getItem(preferenceKey):await SecureStore.getItemAsync(preferenceKey);
        if(active&&!changed.current) setDarkState(value==='dark');
      } catch { /* An unavailable preference store keeps the current theme. */ }
      finally {if(active)setRestored(true);}
    };
    void read();return()=>{active=false;};
  },[]);
  useEffect(()=>{
    if(!restored)return;
    const value=dark?'dark':'light';
    if(Platform.OS==='web') {
      try {globalThis.localStorage.setItem(preferenceKey,value);}catch{}
    } else {void SecureStore.setItemAsync(preferenceKey,value).catch(()=>{});}
  },[dark,restored]);
  const setDark=useCallback<Dispatch<SetStateAction<boolean>>>(value=>{
    changed.current=true;setDarkState(value);
  },[]);
  return <ThemeContext.Provider value={{dark,setDark}}>{children}</ThemeContext.Provider>;
}
export function useAppTheme() {
  const value=useContext(ThemeContext);
  if(!value)throw new Error('ThemeProvider is required.');
  return value;
}
