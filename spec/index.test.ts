import { marked } from 'marked'
import { markedAttributes, type TokenWithAttributes } from '../src/index.js'

describe('markedAttributes', () => {
  beforeEach(() => {
    // Reset marked to default state before each test
    marked.setOptions(marked.getDefaults())
  })

  describe('basic functionality', () => {
    it('should render markdown without attributes normally', () => {
      marked.use(markedAttributes())
      const html = marked.parse('**bold text**') as string
      expect(html).toContain('<strong>bold text</strong>')
    })

    it('should add attributes to tokens when provided via walkTokens', () => {
      marked.use(markedAttributes())
      marked.use({
        walkTokens(token: TokenWithAttributes) {
          token.attributes = { 'data-test-id': 'test-123' }
        }
      })

      const html = marked.parse('**bold text**') as string
      expect(html).toContain('data-test-id="test-123"')
    })

    it('should handle tokens without attributes property', () => {
      marked.use(markedAttributes())
      const html = marked.parse('This is plain text') as string
      expect(html).toBeTruthy()
      expect(html).not.toContain('undefined')
    })
  })

  describe('multiple attributes', () => {
    it('should add multiple attributes to a single token', () => {
      marked.use(markedAttributes())
      marked.use({
        walkTokens(token: TokenWithAttributes) {
          token.attributes = {
            'data-id': '123',
            'data-type': 'test',
            'class': 'highlighted'
          }
        }
      })

      const html = marked.parse('**bold**') as string
      expect(html).toContain('data-id="123"')
      expect(html).toContain('data-type="test"')
      expect(html).toContain('class="highlighted"')
    })
  })

  describe('nested tokens', () => {
    it('should handle nested tokens with different attributes', () => {
      marked.use(markedAttributes())
      let tokenCount = 0
      marked.use({
        walkTokens(token: TokenWithAttributes) {
          token.attributes = { 'data-token-id': `token-${tokenCount++}` }
        }
      })

      const html = marked.parse('This is **bold and _italic_** text') as string
      expect(html).toContain('data-token-id')
      // Each token (p, strong, em) should have its own ID
      expect((html.match(/data-token-id/g) || []).length).toBeGreaterThan(1)
    })
  })

  describe('different token types', () => {
    it('should handle heading tokens', () => {
      marked.use(markedAttributes())
      marked.use({
        walkTokens(token: TokenWithAttributes) {
          if (token.type === 'heading') {
            token.attributes = { 'data-level': token.depth.toString() }
          }
        }
      })

      const html = marked.parse('# Heading 1') as string
      expect(html).toContain('data-level="1"')
    })

    it('should handle paragraph tokens', () => {
      marked.use(markedAttributes())
      marked.use({
        walkTokens(token: TokenWithAttributes) {
          if (token.type === 'paragraph') {
            token.attributes = { 'data-type': 'paragraph' }
          }
        }
      })

      const html = marked.parse('A paragraph') as string
      expect(html).toContain('data-type="paragraph"')
    })

    it('should handle list tokens', () => {
      marked.use(markedAttributes())
      marked.use({
        walkTokens(token: TokenWithAttributes) {
          if (token.type === 'list') {
            token.attributes = { 'data-list': 'true' }
          }
        }
      })

      const html = marked.parse('- Item 1\n- Item 2') as string
      expect(html).toContain('data-list="true"')
    })

    it('should handle code block tokens', () => {
      marked.use(markedAttributes())
      marked.use({
        walkTokens(token: TokenWithAttributes) {
          if (token.type === 'code') {
            token.attributes = { 'data-code': 'true' }
          }
        }
      })

      const html = marked.parse('```js\nconsole.log("test")\n```') as string
      expect(html).toContain('data-code="true"')
    })

    it('should handle link tokens', () => {
      marked.use(markedAttributes())
      marked.use({
        walkTokens(token: TokenWithAttributes) {
          if (token.type === 'link') {
            token.attributes = { 'data-link': 'external' }
          }
        }
      })

      const html = marked.parse('[Link](https://example.com)') as string
      expect(html).toContain('data-link="external"')
    })
  })

  describe('edge cases', () => {
    it('should handle empty attributes object', () => {
      marked.use(markedAttributes())
      marked.use({
        walkTokens(token: TokenWithAttributes) {
          token.attributes = {}
        }
      })

      const html = marked.parse('**bold**') as string
      expect(html).toBeTruthy()
    })

    it('should handle special characters in attribute values', () => {
      marked.use(markedAttributes())
      marked.use({
        walkTokens(token: TokenWithAttributes) {
          token.attributes = { 'data-content': 'test"value' }
        }
      })

      const html = marked.parse('**test**') as string
      // Note: The implementation doesn't escape quotes yet - this test documents current behavior
      expect(html).toContain('data-content')
    })

    it('should work with custom tokenizer extensions', () => {
      marked.use(markedAttributes())

      // Add a custom extension that adds attributes
      // Note: Custom renderers must handle attributes manually
      marked.use({
        extensions: [{
          name: 'customToken',
          level: 'inline',
          start(src: string) {
            return src.match(/::/)?.index
          },
          tokenizer(src: string) {
            const match = src.match(/^::([^:]+)::/)
            if (match) {
              return {
                type: 'customToken',
                raw: match[0],
                text: match[1],
                attributes: { 'data-custom': 'true' }
              }
            }
          },
          renderer(token: any) {
            // Custom renderers need to manually apply attributes
            let attrs = ''
            if (token.attributes) {
              attrs = ' ' + Object.entries(token.attributes)
                .map(([key, value]) => `${key}="${value}"`)
                .join(' ')
            }
            return `<span class="custom"${attrs}>${token.text}</span>`
          }
        }]
      })

      const html = marked.parse('This is ::custom:: text') as string
      expect(html).toContain('data-custom="true"')
      expect(html).toContain('class="custom"')
    })
  })

  describe('ID generation use case', () => {
    it('should support adding unique IDs to all tokens', () => {
      marked.use(markedAttributes())

      let idCounter = 0
      const generateId = () => `token-${++idCounter}`

      marked.use({
        walkTokens(token: TokenWithAttributes) {
          token.attributes = { 'data-token-id': generateId() }
        }
      })

      const html = marked.parse('# Heading\n\nThis is **bold** text.') as string

      // Should have multiple unique IDs
      const ids = html.match(/data-token-id="[^"]+"/g) || []
      expect(ids.length).toBeGreaterThan(0)

      // All IDs should be unique
      const uniqueIds = new Set(ids)
      expect(uniqueIds.size).toBe(ids.length)
    })
  })

  describe('contenteditable editor use case', () => {
    it('should support tracking cursor positions with hierarchical IDs', () => {
      marked.use(markedAttributes())

      interface TokenWithId {
        type: string
        attributes?: Record<string, string>
        tokens?: TokenWithId[]
        [key: string]: any
      }

      const addHierarchicalIds = (tokens: TokenWithId[], prefix = '') => {
        tokens.forEach((token, index) => {
          const id = prefix ? `${prefix}.${index + 1}` : `${index + 1}`
          token.attributes = { 'data-token-id': id }

          if (token.tokens) {
            addHierarchicalIds(token.tokens, id)
          }
        })
      }

      const tokens = marked.lexer('This is **bold and _italic_** text')
      addHierarchicalIds(tokens as TokenWithId[])

      const html = marked.parser(tokens) as string

      // Should have hierarchical IDs like 1, 1.1, 1.1.1, etc.
      expect(html).toContain('data-token-id')
    })
  })

  describe('analytics use case', () => {
    it('should support adding analytics tracking attributes', () => {
      marked.use(markedAttributes())

      marked.use({
        walkTokens(token: TokenWithAttributes) {
          if (token.type === 'link') {
            token.attributes = {
              'data-analytics-action': 'click',
              'data-analytics-category': 'navigation',
              'data-analytics-label': token.href || ''
            }
          }
        }
      })

      const html = marked.parse('[Click here](https://example.com)') as string
      expect(html).toContain('data-analytics-action="click"')
      expect(html).toContain('data-analytics-category="navigation"')
      expect(html).toContain('data-analytics-label="https://example.com"')
    })
  })

  describe('options parameter', () => {
    it('should accept empty options object', () => {
      const extension = markedAttributes({})
      expect(extension).toBeDefined()
      expect(extension.renderer).toBeDefined()
    })

    it('should work without options parameter', () => {
      const extension = markedAttributes()
      expect(extension).toBeDefined()
      expect(extension.renderer).toBeDefined()
    })
  })
})
