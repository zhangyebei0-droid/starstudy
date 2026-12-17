import { useState } from 'react'
import { recordAttempt } from '../../data/localDb/attempts'
import { updateMistakeForAnswer } from '../../data/localDb/mistakes'
import type { Exercise } from '../../types/domain'
import { Card } from '../ui/Card'
import { ContentBlockRenderer } from './ContentBlockRenderer'

interface QuizCardProps {
  exercise: Exercise
  onAnswered?: () => void
}

const submitButtonClass =
  'rounded-pill bg-accent px-5 py-2 text-[12px] font-semibold text-white disabled:opacity-60'
const optionButtonClass =
  'w-full rounded-card border border-line bg-surface px-3 py-2.5 text-left text-[12px] text-ink-soft hover:bg-surface-alt'
const selectedOptionClass = 'border-accent bg-accent-soft text-accent'

function removeSpaces(value: string): string {
  return value.replace(/\s/g, '')
}

export function QuizCard({ exercise, onAnswered }: QuizCardProps) {
  const [selected, setSelected] = useState('')
  const [answer, setAnswer] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [saveError, setSaveError] = useState(false)

  if (exercise.kind !== 'choice' && exercise.kind !== 'fillBlank') {
    return (
      <Card title="练习">
        <p className="text-[12px] text-ink-muted">这种题型下一阶段再做</p>
      </Card>
    )
  }

  const correct =
    exercise.kind === 'choice'
      ? removeSpaces(selected).charAt(0).toUpperCase() ===
        removeSpaces(exercise.answer).charAt(0).toUpperCase()
      : removeSpaces(answer) === removeSpaces(exercise.answer)

  async function handleSubmit() {
    setSubmitted(true)
    setSaveError(false)

    const isCorrect =
      exercise.kind === 'choice'
        ? removeSpaces(selected).charAt(0).toUpperCase() ===
          removeSpaces(exercise.answer).charAt(0).toUpperCase()
        : removeSpaces(answer) === removeSpaces(exercise.answer)
    const userAnswer = exercise.kind === 'choice' ? selected : answer

    try {
      await recordAttempt({
        courseId: exercise.courseId,
        chapterId: exercise.chapterId,
        exerciseId: exercise.exerciseId,
        pointId: exercise.pointId,
        kind: exercise.kind as 'choice' | 'fillBlank',
        userAnswer,
        correct: isCorrect,
      })
      await updateMistakeForAnswer({
        courseId: exercise.courseId,
        chapterId: exercise.chapterId,
        exerciseId: exercise.exerciseId,
        pointId: exercise.pointId,
        userAnswer,
        correct: isCorrect,
      })
      onAnswered?.()
    } catch (err) {
      setSaveError(true)
      console.error('保存答题记录失败', err)
    }
  }

  function handleRetry() {
    setSelected('')
    setAnswer('')
    setSubmitted(false)
    setSaveError(false)
  }

  const renderResult = () => (
    <div className="flex flex-col gap-3">
      <p className={`text-[13px] font-semibold ${correct ? 'text-accent' : 'text-ink'}`}>
        {correct ? '答对了' : `答错了，正确答案是 ${exercise.answer}`}
      </p>
      {exercise.explanation && <ContentBlockRenderer blocks={exercise.explanation} />}
      {saveError && (
        <p className="text-[12px] text-accent">记录保存失败，刷新后这条答题可能不在错题本里</p>
      )}
      <button
        type="button"
        onClick={handleRetry}
        className="w-fit rounded-pill border border-line px-4 py-1.5 text-[12px] font-medium text-ink-soft hover:bg-surface-alt"
      >
        再做一次
      </button>
    </div>
  )

  if (exercise.kind === 'choice') {
    const listBlock = exercise.prompt.find((block) => block.type === 'list')
    const options = listBlock?.type === 'list' ? listBlock.items : []

    return (
      <Card title="选择题">
        <div className="flex flex-col gap-4">
          <ContentBlockRenderer blocks={exercise.prompt} />

          <div className="flex flex-col gap-2">
            {options.map((option) => (
              <button
                key={option}
                type="button"
                disabled={submitted}
                onClick={() => setSelected(option)}
                className={`${optionButtonClass} ${selected === option ? selectedOptionClass : ''}`}
              >
                {option}
              </button>
            ))}
          </div>

          {!submitted ? (
            <button
              type="button"
              disabled={!selected}
              onClick={() => void handleSubmit()}
              className={`${submitButtonClass} w-fit`}
            >
              提交答案
            </button>
          ) : (
            renderResult()
          )}
        </div>
      </Card>
    )
  }

  return (
    <Card title="填空题">
      <div className="flex flex-col gap-4">
        <ContentBlockRenderer blocks={exercise.prompt} />

        {!submitted ? (
          <div className="flex flex-wrap items-center gap-3">
            <input
              type="text"
              value={answer}
              onChange={(event) => setAnswer(event.target.value)}
              placeholder="输入你的答案"
              className="rounded-card border border-line bg-surface px-3 py-2 text-[13px] text-ink outline-none focus:border-accent"
            />
            <button
              type="button"
              disabled={!answer.trim()}
              onClick={() => void handleSubmit()}
              className={submitButtonClass}
            >
              提交答案
            </button>
          </div>
        ) : (
          renderResult()
        )}
      </div>
    </Card>
  )
}
