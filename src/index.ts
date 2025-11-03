import { marked, type Token } from 'marked'

// Type augmentation for marked Tokens
declare module 'marked' {
  namespace Tokens {
    interface Generic {
      attributes?: Record<string, string>
    }
  }
}

/**
 * Token type with attributes property for use in walkTokens
 * @example
 * ```typescript
 * import { type TokenWithAttributes } from 'marked-attributes'
 *
 * marked.use({
 *   walkTokens(token: TokenWithAttributes) {
 *     token.attributes = { 'class': 'my-class' }
 *   }
 * })
 * ```
 */
export type TokenWithAttributes = Token & {
  attributes?: Record<string, string>
}

/**
 * Configuration options for marked-attributes extension
 */
export interface markedAttributesOptions {
  // Reserved for future options like:
  // prefix?: string
  // attributeKey?: string (default 'attributes')
}

/**
 * Creates an HTML attributes string from an object
 * @example createAttributesString({ 'data-id': '123', class: 'foo' }) => 'data-id="123" class="foo"'
 */
function createAttributesString(attributes: Record<string, string>): string {
  return Object.entries(attributes)
    .map(([key, value]) => `${key}="${value}"`)
    .join(' ')
}

/**
 * Regex to match opening HTML tag and capture tag name and suffix
 * Captures: <tag> or <tag with following space, suffix is the closing '>'
 */
const tagNameRegExp = /^<(?<tag>[a-z][a-z0-9\-]*)(?<suffix>\s|>)/i

/**
 * Higher-order function that wraps a renderer function to inject attributes
 * into the rendered HTML from token.attributes property
 */
function withAttributes(render: (...args: any[]) => string): (...args: any[]) => string {
  return function renderAttributes(this: any, token: any) {
    if (!token.attributes) return render.call(this, token)
    const attributesString = createAttributesString(token.attributes)
    const html = render.call(this, token)
    // Fixed regex replacement using callback function for proper capture groups
    return html.replace(tagNameRegExp, (match, tag, suffix) => `<${tag} ${attributesString}${suffix}`)
  }
}

/**
 * Methods to exclude from attribute wrapping.
 * - 'constructor': Not a rendering method
 * - 'options': Not a rendering method (configuration)
 */
const excludedMethods = ['constructor', 'options']

/**
 * Marked extension that adds support for custom HTML attributes on any token.
 *
 * This extension configures marked.js renderer to automatically inject attributes
 * from token.attributes property into all rendered HTML elements. This enables
 * adding data-token-id or other custom attributes to any token during
 * lexing/processing.
 *
 * Uses dynamic iteration through marked.Renderer.prototype to automatically wrap
 * all renderer methods, ensuring compatibility with all current and future
 * renderer methods.
 *
 * @example
 * ```typescript
 * import { marked } from 'marked'
 * import { markedAttributes } from 'marked-attributes'
 *
 * // Enable attribute rendering
 * marked.use(markedAttributes())
 *
 * // Add attributes to tokens using walkTokens
 * marked.use({
 *   walkTokens(token) {
 *     token.attributes = { 'data-token-id': generateId() }
 *   }
 * })
 *
 * const html = marked('**bold text**')
 * // Output: <p><strong data-token-id="...">bold text</strong></p>
 * ```
 *
 * @param options - Configuration options (reserved for future use)
 * @returns Extension object for marked.use()
 */
export function markedAttributes(options: markedAttributesOptions = {}) {
  // Get all renderer method names, excluding non-rendering methods
  const prototypeRenderer = marked.Renderer.prototype
  const rendererMethodNames = Object.getOwnPropertyNames(prototypeRenderer).filter(
    name => !excludedMethods.includes(name)
  )

  // Dynamically wrap all renderer methods with attribute support
  const renderer: Record<string, (...args: any[]) => string> = {}

  for (const methodName of rendererMethodNames) {
    const originalMethod = prototypeRenderer[methodName as keyof typeof prototypeRenderer]
    if (typeof originalMethod === 'function') {
      renderer[methodName] = withAttributes(originalMethod)
    }
  }

  return {
    renderer
  }
}
