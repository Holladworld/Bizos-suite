/*
# Add onboarding and KYC columns to profiles

## Overview
Adds columns needed for onboarding flow persistence:
1. `profiles.onboarding_complete` — boolean flag to skip onboarding on subsequent logins
2. `profiles.id_type` — government ID type selected during onboarding
3. `profiles.home_address` — founder home address from onboarding
4. `profiles.id_number` — government ID number (collected on Profile page, not during onboarding)

## Changes
- ALTER TABLE profiles: ADD COLUMN onboarding_complete boolean DEFAULT false
- ALTER TABLE profiles: ADD COLUMN id_type text
- ALTER TABLE profiles: ADD COLUMN home_address text
- ALTER TABLE profiles: ADD COLUMN id_number text

## Security
- No new RLS policies needed — existing profile owner policies cover these columns
- No data loss — columns are additive with safe defaults
*/

ALTER TABLE profiles ADD COLUMN IF NOT EXISTS onboarding_complete boolean DEFAULT false;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS id_type text;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS home_address text;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS id_number text;
