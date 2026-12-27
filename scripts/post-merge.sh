#!/bin/bash
set -e
export CI=true
npm ci
npm run db:push
