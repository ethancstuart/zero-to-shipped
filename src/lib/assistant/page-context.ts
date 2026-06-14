/**
 * Page-aware starter questions for the assistant widget.
 *
 * Pure functions: given a pathname, return three short prompts that make sense
 * for that surface. Used by the ChatWidget when there's no message history.
 *
 * Add new routes by extending matchContext — the widget renders whatever
 * comes back without further conditional logic.
 */

export type PageContext =
  | { kind: 'home' }
  | { kind: 'tool'; company: string; product: string }
  | { kind: 'tool-company'; company: string }
  | { kind: 'tools-index' }
  | { kind: 'pulse-detail'; slug: string }
  | { kind: 'pulse-index' }
  | { kind: 'learn-detail'; slug: string }
  | { kind: 'learn-index' }
  | { kind: 'which-tool' }
  | { kind: 'compare' }
  | { kind: 'for-role'; slug: string }
  | { kind: 'observatory' }
  | { kind: 'default' }

export function matchContext(pathname: string): PageContext {
  // Strip trailing slash + query.
  const clean = pathname.split('?')[0].replace(/\/$/, '') || '/'

  if (clean === '/') return { kind: 'home' }
  if (clean === '/which-tool' || clean === '/which-tool/advanced')
    return { kind: 'which-tool' }
  if (clean === '/compare') return { kind: 'compare' }
  if (clean === '/system/observatory') return { kind: 'observatory' }
  if (clean === '/tools') return { kind: 'tools-index' }
  if (clean === '/pulse') return { kind: 'pulse-index' }
  if (clean === '/learn') return { kind: 'learn-index' }

  const toolMatch = clean.match(/^\/tools\/([^/]+)\/([^/]+)$/)
  if (toolMatch) return { kind: 'tool', company: toolMatch[1], product: toolMatch[2] }
  const toolCompanyMatch = clean.match(/^\/tools\/([^/]+)$/)
  if (toolCompanyMatch) return { kind: 'tool-company', company: toolCompanyMatch[1] }
  const pulseMatch = clean.match(/^\/pulse\/([^/]+)$/)
  if (pulseMatch) return { kind: 'pulse-detail', slug: pulseMatch[1] }
  const learnMatch = clean.match(/^\/learn\/([^/]+)$/)
  if (learnMatch) return { kind: 'learn-detail', slug: learnMatch[1] }
  const forMatch = clean.match(/^\/for\/([^/]+)$/)
  if (forMatch) return { kind: 'for-role', slug: forMatch[1] }

  return { kind: 'default' }
}

function titleCase(slug: string): string {
  return slug
    .split('-')
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
    .join(' ')
}

const KNOWN_TOOL_PEERS: Record<string, string> = {
  'claude-code': 'Cursor',
  codex: 'Claude Code',
  cursor: 'Claude Code',
  'gemini-cli': 'Claude Code',
  bolt: 'Lovable',
  lovable: 'Bolt',
  replit: 'Lovable',
  v0: 'Lovable',
  windsurf: 'Cursor',
}

export interface Starter {
  label: string
  query: string
}

/**
 * Return three starter prompts for the given pathname. Always returns
 * exactly three so the widget UI stays predictable.
 */
export function getStarterQuestions(pathname: string): Starter[] {
  const ctx = matchContext(pathname)

  switch (ctx.kind) {
    case 'home':
      return [
        { label: 'Take the wizard', query: 'Which AI coding tool should I use? Take me through the wizard.' },
        { label: 'What is Prototype Studio?', query: 'In one paragraph, what is Prototype Studio?' },
        { label: 'Best tool right now', query: 'What is the best AI coding tool to learn right now and why?' },
      ]
    case 'tool': {
      const productName = titleCase(ctx.product)
      const peer = KNOWN_TOOL_PEERS[ctx.product] ?? 'Cursor'
      return [
        { label: `Compare with ${peer}`, query: `How does ${productName} compare to ${peer}?` },
        { label: 'When should I reach for it?', query: `When would you reach for ${productName} over the alternatives?` },
        { label: 'Latest releases', query: `What changed in ${productName} recently?` },
      ]
    }
    case 'tool-company': {
      const companyName = titleCase(ctx.company)
      return [
        { label: `${companyName} tools overview`, query: `Give me a quick overview of all ${companyName} AI coding tools.` },
        { label: 'Which one to start with', query: `Which ${companyName} tool should I start with as a non-engineer?` },
        { label: 'Compare with rivals', query: `How do ${companyName} tools compare to the rest of the field?` },
      ]
    }
    case 'tools-index':
      return [
        { label: 'Take the wizard', query: 'Which tool should I use? Walk me through the wizard.' },
        { label: 'Compare side-by-side', query: 'Open the comparison playground and show me Claude Code vs Codex vs Cursor.' },
        { label: 'What changed this week', query: 'Summarize this week in AI coding tool releases.' },
      ]
    case 'pulse-detail':
      return [
        { label: 'Related briefs', query: 'Show me related Pulse briefs and content for this one.' },
        { label: 'TL;DR for a PM', query: 'Summarize this brief in three sentences for a product manager.' },
        { label: 'What should I try?', query: 'Based on this brief, what should I actually try this week?' },
      ]
    case 'pulse-index':
      return [
        { label: 'This week in AI coding', query: 'What happened this week across AI coding tools?' },
        { label: 'Latest weekly digest', query: 'Show me the latest weekly digest.' },
        { label: 'What I should pay attention to', query: 'What in Pulse should a non-engineer pay attention to right now?' },
      ]
    case 'learn-detail':
      return [
        { label: 'Next module', query: 'What module should I take after this one?' },
        { label: 'Common mistakes', query: 'What are the most common mistakes in this module?' },
        { label: 'Apply it today', query: 'How would I apply what I learn here to a real project this afternoon?' },
      ]
    case 'learn-index':
      return [
        { label: 'Where to start', query: 'I have never coded. Which module should I start with?' },
        { label: 'Best path for a PM', query: 'What is the best learning path through the course for a product manager?' },
        { label: 'Capstone ideas', query: 'Give me three capstone project ideas a non-engineer could ship in a week.' },
      ]
    case 'which-tool':
      return [
        { label: 'Help me answer', query: 'Walk me through how to answer the wizard if I am not sure.' },
        { label: 'Why these tools', query: 'Why does the wizard only recommend these specific tools?' },
        { label: 'Switch later', query: 'Can I switch tools later or am I locked in once I pick?' },
      ]
    case 'compare':
      return [
        { label: 'Set priorities for a PM', query: 'How should a product manager weight the categories in this comparison?' },
        { label: 'Why these scores', query: 'How are the comparison scores calculated?' },
        { label: 'Talk me through the winner', query: 'Explain why the top-scoring tool came out on top.' },
      ]
    case 'for-role': {
      const role = titleCase(ctx.slug.replace(/s$/, ''))
      return [
        { label: 'Start here', query: `As a ${role.toLowerCase()}, what should I do first?` },
        { label: 'Capstone ideas', query: `Give me capstone project ideas tailored to a ${role.toLowerCase()}.` },
        { label: 'How long will this take', query: `Realistically, how long does this course take for a ${role.toLowerCase()}?` },
      ]
    }
    case 'observatory':
      return [
        { label: 'What is this?', query: 'Explain what the Observatory shows and why it is public.' },
        { label: 'How agents work', query: 'Walk me through how the Watcher → Analyst → Writer pipeline works.' },
        { label: 'Cost per brief', query: 'What does it cost to generate a single Pulse brief?' },
      ]
    case 'default':
    default:
      return [
        { label: 'What is Prototype Studio?', query: 'In one paragraph, what is Prototype Studio?' },
        { label: 'Take the wizard', query: 'Which AI coding tool should I use?' },
        { label: 'What changed this week', query: 'What happened this week in AI coding?' },
      ]
  }
}
