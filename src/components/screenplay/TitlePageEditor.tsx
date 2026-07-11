import React from 'react';
import { useScreenplayStore } from '@/store/screenplayStore';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

const TitlePageEditor: React.FC = () => {
  const { document, updateTitlePage } = useScreenplayStore();
  const tp = document.titlePage;

  return (
    <div className="script-page screenplay-font mx-auto my-8 flex flex-col justify-between" style={{ minHeight: '11in' }}>
      <div />
      <div className="text-center space-y-4" style={{ marginTop: '3in' }}>
        <h1 className="text-2xl font-bold tracking-wide uppercase">
          <input
            className="bg-transparent text-center w-full outline-none screenplay-font text-2xl font-bold uppercase"
            value={tp.title}
            onChange={(e) => updateTitlePage({ title: e.target.value })}
            placeholder="TITLE"
            style={{ color: 'hsl(var(--script-text))' }}
          />
        </h1>
        <div className="space-y-1">
          <p className="text-sm">Written by</p>
          <input
            className="bg-transparent text-center w-full outline-none screenplay-font"
            value={tp.writtenBy}
            onChange={(e) => updateTitlePage({ writtenBy: e.target.value })}
            placeholder="Author Name"
            style={{ color: 'hsl(var(--script-text))' }}
          />
        </div>
        {tp.basedOn && (
          <div>
            <p className="text-sm">Based on</p>
            <input
              className="bg-transparent text-center w-full outline-none screenplay-font"
              value={tp.basedOn}
              onChange={(e) => updateTitlePage({ basedOn: e.target.value })}
              style={{ color: 'hsl(var(--script-text))' }}
            />
          </div>
        )}
      </div>
      <div className="flex justify-between items-end pb-4">
        <div className="text-left space-y-1">
          <textarea
            className="bg-transparent outline-none screenplay-font text-xs resize-none w-64"
            value={tp.contactInfo}
            onChange={(e) => updateTitlePage({ contactInfo: e.target.value })}
            placeholder="Contact information"
            rows={3}
            style={{ color: 'hsl(var(--script-text))' }}
          />
        </div>
        <div className="text-right space-y-1 text-xs">
          <input
            className="bg-transparent text-right w-full outline-none screenplay-font text-xs"
            value={tp.draftDate}
            onChange={(e) => updateTitlePage({ draftDate: e.target.value })}
            placeholder="Draft date"
            style={{ color: 'hsl(var(--script-text))' }}
          />
          <input
            className="bg-transparent text-right w-full outline-none screenplay-font text-xs"
            value={tp.productionCompany}
            onChange={(e) => updateTitlePage({ productionCompany: e.target.value })}
            placeholder="Production company"
            style={{ color: 'hsl(var(--script-text))' }}
          />
        </div>
      </div>
    </div>
  );
};

export default TitlePageEditor;
