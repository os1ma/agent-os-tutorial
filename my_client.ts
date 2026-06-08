import 'dotenv/config'
import { createClient } from 'rivetkit/client'
import type { registry } from './server'

const client = createClient<typeof registry>('http://localhost:6420')
const agent = client.vm.getOrCreate(['my-agent']).connect()

// Subscribe to streaming events
agent.on('sessionEvent', (data) => {
  console.log(data.event)
})

// Create a session and send a prompt
const session = await agent.createSession('pi', {
  env: { ANTHROPIC_API_KEY: process.env.ANTHROPIC_API_KEY! }
})
await agent.sendPrompt(
  session.sessionId,
  'Write a hello world script to /home/user/hello.js'
)

// NOTE: `exec('cat ...')` does NOT work in this environment — exec'd
// commands can write files but every read returns "Permission denied"
// (a platform-level bug in the agent-os WASM exec sandbox; the spawn
// also warns "could not retrieve pid for child process"). So read the
// file through the VFS API instead, which runs on the main thread and
// works reliably. readFile returns a Uint8Array.
const content = await agent.readFile('/home/user/hello.js')
console.log('--- hello.js ---')
console.log(new TextDecoder().decode(content as Uint8Array))

// The persistent connection (.connect()) keeps the event loop alive,
// so exit explicitly once we're done.
process.exit(0)
