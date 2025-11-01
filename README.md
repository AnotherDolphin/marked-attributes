# marked-attributes

A [marked.js](https://marked.js.org/) extension that allows you to add custom HTML attributes (including CSS classes, data attributes, IDs, etc.) to tokens during the rendering process.

## Why Use This?

- **Programmatic Control**: Add attributes dynamically based on token properties, position, or external data—without modifying your markdown source
- **Dynamic Logic**: Generate IDs from counters, add classes based on heading depth, inject tracking attributes conditionally
- **Simpler Than Custom Renderers**: No need to override 20+ renderer methods manually; works automatically for all token types
- **Clean Markdown**: Keep your markdown portable and readable without inline syntax like `{.class #id}` required

## Installation

```bash
npm install marked-attributes
```

## Usage

### Basic Setup

```javascript
import { marked } from 'marked'
import { markedTokenAttributes } from 'marked-attributes'

// Enable attribute rendering
marked.use(markedTokenAttributes())

// Now use marked as normal
const html = marked.parse('**bold text**')
```

### Adding Attributes with `walkTokens`

The most common way to add attributes is using marked's `walkTokens` hook:

```javascript
import { marked } from 'marked'
import { markedTokenAttributes } from 'marked-attributes'

marked.use(markedTokenAttributes())

// Add unique IDs to all tokens
let idCounter = 0
marked.use({
  walkTokens(token) {
    token.attributes = {
      'data-token-id': `token-${++idCounter}`
    }
  }
})

const html = marked.parse('This is **bold** text')
// Output: <p data-token-id="token-1">This is <strong data-token-id="token-2">bold</strong> text</p>
```

### Dynamic Attributes Based on Token Properties

```javascript
marked.use(markedTokenAttributes())

let headingCounter = 0

marked.use({
  walkTokens(token) {
    // Dynamic IDs for headings
    if (token.type === 'heading') {
      headingCounter++
      token.attributes = {
        'id': `heading-${headingCounter}`,
        'class': `level-${token.depth}`,
        'data-level': token.depth.toString()
      }
    }

    // Add analytics tracking to external links only
    if (token.type === 'link' && token.href.startsWith('http')) {
      token.attributes = {
        'data-analytics-action': 'click',
        'data-analytics-label': token.href,
        'rel': 'noopener noreferrer',
        'target': '_blank'
      }
    }
  }
})

const html = marked.parse('# Title\n\nVisit [example](https://example.com)')
// Output: <h1 id="heading-1" class="level-1" data-level="1">Title</h1>
//         <a href="..." data-analytics-action="click" rel="noopener noreferrer" target="_blank">example</a>
```

### Hierarchical Token IDs

Useful for contenteditable markdown editors to track cursor positions:

```javascript
marked.use(markedTokenAttributes())

const addHierarchicalIds = (tokens, prefix = '') => {
  tokens.forEach((token, index) => {
    const id = prefix ? `${prefix}.${index + 1}` : `${index + 1}`
    token.attributes = { 'data-token-id': id }

    if (token.tokens) {
      addHierarchicalIds(token.tokens, id)
    }
  })
}

const tokens = marked.lexer('This is **bold and _italic_** text')
addHierarchicalIds(tokens)
const html = marked.parser(tokens)

// Outputs hierarchical IDs like: 1, 1.1, 1.1.1, etc.
```

### Using with Custom Extensions

```javascript
marked.use(markedTokenAttributes())

marked.use({
  extensions: [{
    name: 'customToken',
    level: 'inline',
    start(src) {
      return src.match(/::/)?.index
    },
    tokenizer(src) {
      const match = src.match(/^::([^:]+)::/)
      if (match) {
        return {
          type: 'customToken',
          raw: match[0],
          text: match[1],
          // Add attributes directly in your tokenizer
          attributes: {
            'data-custom': 'true',
            'class': 'custom-token'
          }
        }
      }
    },
    renderer(token) {
      return `<span>${token.text}</span>`
    }
  }]
})

const html = marked.parse('This is ::custom:: text')
// Output includes: <span data-custom="true" class="custom-token">custom</span>
```

## Use Cases

### 1. CSS Styling with Custom Classes

Add CSS classes to any markdown element for custom styling:

```javascript
marked.use(markedTokenAttributes())

marked.use({
  walkTokens(token) {
    // Add classes to headings
    if (token.type === 'heading') {
      token.attributes = {
        'class': `heading-${token.depth} custom-heading`
      }
    }

    // Style blockquotes
    if (token.type === 'blockquote') {
      token.attributes = { 'class': 'callout-box' }
    }

    // Add classes to code blocks based on language
    if (token.type === 'code') {
      token.attributes = {
        'class': `code-block language-${token.lang || 'plain'}`
      }
    }
  }
})

const html = marked.parse('# Title\n\n> Quote\n\n```js\ncode\n```')
// Output includes: class="heading-1 custom-heading", class="callout-box", etc.
```

### 2. Contenteditable Markdown Editors

Track cursor positions and map them back to markdown tokens:

```javascript
token.attributes = { 'data-token-id': generateUniqueId() }
```

### 3. E2E Testing

Add stable test IDs to rendered elements:

```javascript
token.attributes = { 'data-testid': `${token.type}-${index}` }
```

### 4. Analytics Tracking

Track user interactions with specific markdown elements:

```javascript
if (token.type === 'link') {
  token.attributes = {
    'data-analytics-action': 'click',
    'data-analytics-category': 'navigation'
  }
}
```

### 5. Accessibility Enhancements

Add ARIA attributes or other accessibility features:

```javascript
if (token.type === 'heading') {
  token.attributes = {
    'role': 'heading',
    'aria-level': token.depth.toString()
  }
}
```

### 6. Interactive Features

Add data attributes for JavaScript functionality:

```javascript
token.attributes = {
  'data-interactive': 'true',
  'data-component': 'markdown-element'
}
```

## API

### `markedTokenAttributes(options?)`

Returns an extension object for use with `marked.use()`.

**Parameters:**
- `options` (optional): Configuration object (reserved for future use)

**Returns:** Extension object compatible with `marked.use()`

### TypeScript

The extension automatically augments the `marked` module's `Token` interface to include the optional `attributes` property:

```typescript
import { marked, type Token } from 'marked'
import { markedTokenAttributes } from 'marked-attributes'

marked.use(markedTokenAttributes())

// TypeScript now recognizes token.attributes
marked.use({
  walkTokens(token: Token) {
    token.attributes = { 'data-id': '123' } // ✓ Type-safe
  }
})
```

## How It Works

The extension wraps all renderer methods in marked.js to intercept the rendered HTML and inject attributes from the `token.attributes` property into the opening HTML tag. This approach:

- Works with all token types (paragraphs, headings, lists, code blocks, links, etc.)
- Maintains compatibility with other marked extensions
- Has minimal performance overhead
- Automatically supports future renderer methods

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## License

MIT

## Credits

Inspired by the need to track token positions in contenteditable markdown editors.
