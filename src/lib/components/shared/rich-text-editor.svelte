<script lang="ts">
	import { onDestroy, onMount } from 'svelte';
	import { Editor } from '@tiptap/core';
	import Image from '@tiptap/extension-image';
	import StarterKit from '@tiptap/starter-kit';
	import {
		Bold,
		Code,
		Heading2,
		Heading3,
		ImagePlus,
		Italic,
		Link2,
		List,
		ListOrdered,
		Minus,
		Quote,
		Redo2,
		Strikethrough,
		Underline as UnderlineIcon,
		Undo2
	} from 'lucide-svelte';
	import MediaPicker from '#lib/components/shared/media-picker.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { cn } from '#lib/utils.js';

	let {
		name = 'content',
		value = $bindable('')
	}: {
		name?: string;
		value?: string;
	} = $props();

	let element: HTMLDivElement | undefined = $state();
	let editor: Editor | undefined = $state();
	let revision = $state(0);

	let activePanel = $state<'none' | 'link'>('none');
	let linkUrl = $state('');
	let mediaPickerOpen = $state(false);

	onMount(() => {
		if (!element) return;

		const instance = new Editor({
			element,
			extensions: [
				StarterKit.configure({
					heading: { levels: [2, 3] },
					link: { openOnClick: false }
				}),
				Image.configure({
					HTMLAttributes: {
						loading: 'lazy'
					}
				})
			],
			content: value || '<p></p>',
			editorProps: {
				attributes: {
					class: 'kb-prose min-h-[320px] px-4 py-3 text-sm text-foreground'
				}
			},
			onTransaction: () => {
				revision += 1;
			},
			onUpdate: ({ editor: ed }) => {
				value = ed.getHTML();
			}
		});

		editor = instance;
	});

	onDestroy(() => {
		editor?.destroy();
	});

	function isActive(type: string, attrs?: Record<string, unknown>): boolean {
		void revision;
		return editor?.isActive(type, attrs) ?? false;
	}

	function toggleLinkPanel() {
		if (activePanel === 'link') {
			activePanel = 'none';
			return;
		}
		const attrs = editor?.getAttributes('link') as { href?: unknown } | undefined;
		const prev = attrs?.href;
		linkUrl = typeof prev === 'string' ? prev : '';
		activePanel = 'link';
	}

	function applyLink() {
		if (!editor) return;
		const trimmed = linkUrl.trim();
		if (!trimmed) {
			editor.chain().focus().extendMarkRange('link').unsetLink().run();
		} else {
			editor.chain().focus().extendMarkRange('link').setLink({ href: trimmed }).run();
		}
		activePanel = 'none';
	}

	function handleMediaSelect(media: { url: string; alt: string }) {
		if (!editor) return;
		editor
			.chain()
			.focus()
			.setImage({ src: media.url, alt: media.alt || undefined })
			.run();
	}
</script>

<input type="hidden" {name} {value} />

<div class="overflow-hidden rounded-lg border border-input bg-background">
	<div
		role="toolbar"
		aria-label="Pemformatan artikel"
		class="flex flex-wrap items-center gap-1 border-b border-border bg-muted/40 p-1.5"
	>
		<Button
			type="button"
			variant="ghost"
			size="icon-sm"
			aria-label="Tebal (Bold)"
			aria-pressed={isActive('bold')}
			class={cn(isActive('bold') && 'bg-muted text-foreground')}
			onclick={() => editor?.chain().focus().toggleBold().run()}
		>
			<Bold class="size-4" aria-hidden="true" />
		</Button>
		<Button
			type="button"
			variant="ghost"
			size="icon-sm"
			aria-label="Miring (Italic)"
			aria-pressed={isActive('italic')}
			class={cn(isActive('italic') && 'bg-muted text-foreground')}
			onclick={() => editor?.chain().focus().toggleItalic().run()}
		>
			<Italic class="size-4" aria-hidden="true" />
		</Button>
		<Button
			type="button"
			variant="ghost"
			size="icon-sm"
			aria-label="Garis bawah (Underline)"
			aria-pressed={isActive('underline')}
			class={cn(isActive('underline') && 'bg-muted text-foreground')}
			onclick={() => editor?.chain().focus().toggleUnderline().run()}
		>
			<UnderlineIcon class="size-4" aria-hidden="true" />
		</Button>
		<Button
			type="button"
			variant="ghost"
			size="icon-sm"
			aria-label="Coret (Strikethrough)"
			aria-pressed={isActive('strike')}
			class={cn(isActive('strike') && 'bg-muted text-foreground')}
			onclick={() => editor?.chain().focus().toggleStrike().run()}
		>
			<Strikethrough class="size-4" aria-hidden="true" />
		</Button>

		<span class="mx-1 h-4 w-px bg-border" aria-hidden="true"></span>

		<Button
			type="button"
			variant="ghost"
			size="icon-sm"
			aria-label="Heading 2"
			aria-pressed={isActive('heading', { level: 2 })}
			class={cn(isActive('heading', { level: 2 }) && 'bg-muted text-foreground')}
			onclick={() => editor?.chain().focus().toggleHeading({ level: 2 }).run()}
		>
			<Heading2 class="size-4" aria-hidden="true" />
		</Button>
		<Button
			type="button"
			variant="ghost"
			size="icon-sm"
			aria-label="Heading 3"
			aria-pressed={isActive('heading', { level: 3 })}
			class={cn(isActive('heading', { level: 3 }) && 'bg-muted text-foreground')}
			onclick={() => editor?.chain().focus().toggleHeading({ level: 3 }).run()}
		>
			<Heading3 class="size-4" aria-hidden="true" />
		</Button>

		<span class="mx-1 h-4 w-px bg-border" aria-hidden="true"></span>

		<Button
			type="button"
			variant="ghost"
			size="icon-sm"
			aria-label="Daftar poin"
			aria-pressed={isActive('bulletList')}
			class={cn(isActive('bulletList') && 'bg-muted text-foreground')}
			onclick={() => editor?.chain().focus().toggleBulletList().run()}
		>
			<List class="size-4" aria-hidden="true" />
		</Button>
		<Button
			type="button"
			variant="ghost"
			size="icon-sm"
			aria-label="Daftar bernomor"
			aria-pressed={isActive('orderedList')}
			class={cn(isActive('orderedList') && 'bg-muted text-foreground')}
			onclick={() => editor?.chain().focus().toggleOrderedList().run()}
		>
			<ListOrdered class="size-4" aria-hidden="true" />
		</Button>
		<Button
			type="button"
			variant="ghost"
			size="icon-sm"
			aria-label="Kutipan (Blockquote)"
			aria-pressed={isActive('blockquote')}
			class={cn(isActive('blockquote') && 'bg-muted text-foreground')}
			onclick={() => editor?.chain().focus().toggleBlockquote().run()}
		>
			<Quote class="size-4" aria-hidden="true" />
		</Button>
		<Button
			type="button"
			variant="ghost"
			size="icon-sm"
			aria-label="Blok kode"
			aria-pressed={isActive('codeBlock')}
			class={cn(isActive('codeBlock') && 'bg-muted text-foreground')}
			onclick={() => editor?.chain().focus().toggleCodeBlock().run()}
		>
			<Code class="size-4" aria-hidden="true" />
		</Button>
		<Button
			type="button"
			variant="ghost"
			size="icon-sm"
			aria-label="Garis pemisah"
			onclick={() => editor?.chain().focus().setHorizontalRule().run()}
		>
			<Minus class="size-4" aria-hidden="true" />
		</Button>

		<span class="mx-1 h-4 w-px bg-border" aria-hidden="true"></span>

		<Button
			type="button"
			variant="ghost"
			size="icon-sm"
			aria-label="Sisipkan link"
			aria-pressed={activePanel === 'link' || isActive('link')}
			class={cn((activePanel === 'link' || isActive('link')) && 'bg-muted text-foreground')}
			onclick={toggleLinkPanel}
		>
			<Link2 class="size-4" aria-hidden="true" />
		</Button>
		<Button
			type="button"
			variant="ghost"
			size="icon-sm"
			aria-label="Sisipkan gambar"
			onclick={() => {
				activePanel = 'none';
				mediaPickerOpen = true;
			}}
		>
			<ImagePlus class="size-4" aria-hidden="true" />
		</Button>

		<span class="mx-1 h-4 w-px bg-border" aria-hidden="true"></span>

		<Button
			type="button"
			variant="ghost"
			size="icon-sm"
			aria-label="Undo"
			onclick={() => editor?.chain().focus().undo().run()}
		>
			<Undo2 class="size-4" aria-hidden="true" />
		</Button>
		<Button
			type="button"
			variant="ghost"
			size="icon-sm"
			aria-label="Redo"
			onclick={() => editor?.chain().focus().redo().run()}
		>
			<Redo2 class="size-4" aria-hidden="true" />
		</Button>
	</div>

	{#if activePanel === 'link'}
		<div class="flex flex-wrap items-center gap-2 border-b border-border bg-muted/20 px-3 py-2">
			<Input
				type="url"
				bind:value={linkUrl}
				placeholder="https://example.com"
				class="h-8 flex-1 text-xs"
			/>
			<Button type="button" size="sm" onclick={applyLink}>Terapkan</Button>
			<Button
				type="button"
				variant="ghost"
				size="sm"
				onclick={() => {
					editor?.chain().focus().unsetLink().run();
					activePanel = 'none';
				}}
			>
				Hapus Link
			</Button>
		</div>
	{/if}

	<div bind:this={element}></div>
</div>

<MediaPicker bind:open={mediaPickerOpen} onselect={handleMediaSelect} />
