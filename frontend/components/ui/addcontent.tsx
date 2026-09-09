import { useState } from "react";
import { type Content } from "../front";
export interface AddContentModalProps {
    onClose: () => void;
    onSubmit: (content: Omit<Content, 'id'>) => void;
}

export function AddContentModal({ onClose, onSubmit }: AddContentModalProps) {
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [link, setLink] = useState('');
    const [type, setType] = useState<'youtube' | 'twitter' | 'document' | 'instagram'>('youtube');
    const [isPublic, setIsPublic] = useState(true);
    
    const [tagInput, setTagInput] = useState('');
    const [tags, setTags] = useState<string[]>([]);

    const handleAddTag = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            const trimmed = tagInput.trim().replace(/^#/, '');
            if (trimmed && tags.length < 5 && !tags.includes(trimmed)) {
                setTags([...tags, trimmed]);
                setTagInput('');
            }
        }
    };

    const handleRemoveTag = (tagToRemove: string) => {
        setTags(tags.filter((t) => t !== tagToRemove));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!title || !link) return;

        onSubmit({
            title,
            link,
            type,
            description,
            tags,
            is_public: isPublic,
        });
        onClose();
    };

    return (
        <div 
            onClick={onClose}
            className="fixed inset-0 z-50 bg-black/20 backdrop-blur-sm flex justify-center items-center p-4"
        >
            <div 
                onClick={(e) => e.stopPropagation()}
                className="bg-white w-full max-w-md rounded-2xl p-6 shadow-2xl flex flex-col gap-4 animate-in fade-in zoom-in-95 duration-150"
            >
                <div className="flex justify-between items-center border-b pb-3">
                    <h2 className="text-gray-900 font-bold text-lg">Add New Content</h2>
                    <button 
                        onClick={onClose} 
                        className="text-gray-400 hover:text-gray-600 font-bold text-sm p-1 rounded-lg"
                    >
                        ✕
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="flex flex-col gap-3">
                    {/* Title */}
                    <div>
                        <label className="block text-xs font-semibold text-gray-700 mb-1">Title *</label>
                        <input
                            type="text"
                            required
                            placeholder="Enter content title"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                    </div>

                    {/* Description */}
                    <div>
                        <label className="block text-xs font-semibold text-gray-700 mb-1">Description</label>
                        <textarea
                            rows={2}
                            placeholder="Enter brief description"
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
                        />
                    </div>

                    {/* Link */}
                    <div>
                        <label className="block text-xs font-semibold text-gray-700 mb-1">URL Link *</label>
                        <input
                            type="url"
                            required
                            placeholder="https://..."
                            value={link}
                            onChange={(e) => setLink(e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                    </div>

                    {/* Type Select & Visibility Toggle */}
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="block text-xs font-semibold text-gray-700 mb-1">Type</label>
                            <select
                                value={type}
                                onChange={(e) => setType(e.target.value as Content['type'])}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
                            >
                                <option value="youtube">YouTube</option>
                                <option value="twitter">Twitter / X</option>
                                <option value="instagram">Instagram</option>
                                <option value="document">Website</option>
                            </select>
                        </div>

                        <div>
                            <label className="block text-xs font-semibold text-gray-700 mb-1">Visibility</label>
                            <button
                                type="button"
                                onClick={() => setIsPublic(!isPublic)}
                                className={`w-full py-2 px-3 rounded-lg text-xs font-semibold border transition-colors flex justify-center items-center gap-1.5 ${
                                    isPublic 
                                        ? 'bg-emerald-50 text-emerald-700 border-emerald-300' 
                                        : 'bg-slate-100 text-slate-700 border-slate-300'
                                }`}
                            >
                                {isPublic ? 'Public' : 'Private'}
                            </button>
                        </div>
                    </div>

                    {/* Tags Input (Max 5) */}
                    <div>
                        <div className="flex justify-between items-center mb-1">
                            <label className="text-xs font-semibold text-gray-700">Tags (Press Enter to add)</label>
                            <span className="text-[10px] text-gray-400">{tags.length}/5</span>
                        </div>
                        <input
                            type="text"
                            disabled={tags.length >= 5}
                            placeholder={tags.length >= 5 ? "Max 5 tags reached" : "Type tag and press Enter"}
                            value={tagInput}
                            onChange={(e) => setTagInput(e.target.value)}
                            onKeyDown={handleAddTag}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:bg-gray-50"
                        />

                        {/* Tag Bubbles List */}
                        <div className="flex flex-wrap gap-1.5 mt-2">
                            {tags.map((tag) => (
                                <span
                                    key={tag}
                                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-indigo-50 text-indigo-700 border border-indigo-200"
                                >
                                    <button
                                        type="button"
                                        onClick={() => handleRemoveTag(tag)}
                                        className="hover:text-red-500 text-indigo-400 font-bold"
                                    >
                                        x
                                    </button>
                                    #{tag}
                                </span>
                            ))}
                        </div>
                    </div>

                    {/* Form Actions */}
                    <div className="flex justify-end gap-2 mt-4">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-4 py-2 border border-gray-300 rounded-lg text-xs font-semibold text-gray-700 hover:bg-gray-50 transition-all cursor-pointer"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            className="px-4 py-2 bg-[#5046e4] hover:bg-[#4338ca] text-white rounded-lg text-xs font-semibold shadow-sm transition-all cursor-pointer"
                        >
                            Add Content
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}