import React from 'react';
import { GetServerSideProps, NextPage } from 'next';
import { supabase } from '../lib/supabaseClient';

// This props interface defines what the page component will receive
interface TestPageProps {
  success: boolean;
  error?: string;
}

// This is the React component for the page
const TestConnectionPage: NextPage<TestPageProps> = ({ success, error }: TestPageProps) => {
  return (
    <div style={{ padding: '2rem', fontFamily: 'sans-serif' }}>
      <h1>Supabase Connection Test</h1>
      {success ? (
        <p style={{ color: 'green' }}>✅ Connection successful!</p>
      ) : (
        <p style={{ color: 'red' }}>❌ Connection failed: {error}</p>
      )}
      <p>Check the terminal where `npm run dev` is running for data logs.</p>
    </div>
  );
};

// This function runs ON THE SERVER before the page is sent to the browser
export const getServerSideProps: GetServerSideProps = async () => {
  console.log('Attempting to connect to Supabase...');

  try {
    // We try to fetch from 'regions'. 
    // Our RLS policy "Allow public read access" should let this work.
    const { data, error } = await supabase.from('regions').select('*');

    if (error) {
      // Handle Supabase-specific errors
      console.error('Supabase error:', error.message);
      return {
        props: {
          success: false,
          error: error.message,
        },
      };
    }

    // If we get here, the connection worked
    console.log('✅ Success! Fetched data:', data);
    return {
      props: {
        success: true,
      },
    };
  } catch (e: any) {
    // Handle general network/init errors
    console.error('General error:', e.message);
    return {
      props: {
        success: false,
        error: e.message,
      },
    };
  }
};

export default TestConnectionPage;