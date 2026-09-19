import { useEffect, useRef, useState } from "react"
import { categories, type Purchase } from "../types/purchase"
import { isCalendarDate, today } from "../services/prediction"
export default function PurchaseForm({
  onClose,
  onSave,
}: {
  onClose: () => void
  onSave: (p: Purchase) => boolean
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})
  useEffect(() => {
    const previous = document.activeElement as HTMLElement
    dialog.current?.showModal()
    const overflow = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      document.body.style.overflow = overflow
      previous?.focus()
    }
  }, [])
  return (
    <dialog
      ref={dialog}
      onCancel={onClose}
      className="purchase-dialog"
      aria-labelledby="purchase-title"
    >
      <div className="flex justify-between items-center mb-5">
        <h2 id="purchase-title" className="text-xl font-bold">
          구매 기록 추가
        </h2>
        <button
          type="button"
          className="btn-secondary"
          onClick={onClose}
          aria-label="닫기"
        >
          ✕
        </button>
      </div>
      <p className="text-sm text-navy/60 mb-5">
        같은 제품명·카테고리·용량의 기록을 모아 분석해요.
      </p>
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault()
          const form = new FormData(e.currentTarget)
          const value = (key: string) => String(form.get(key) || "").trim()
          const err: Record<string, string> = {}
          if (!value("name")) err.name = "제품명을 입력해 주세요."
          for (const key of ["name", "capacity", "store", "memo"]) {
            if (value(key).length > (key === "memo" ? 500 : 120)) err[key] = "입력이 너무 길어요."
          }
          if (!categories.includes(value("category") as Purchase["category"]))
            err.category = "카테고리를 선택해 주세요."
          if (
            !isCalendarDate(value("date"))
          )
            err.date = "구매일을 입력해 주세요."
          else if (value("date") > today())
            err.date = "미래 날짜는 등록할 수 없어요."
          if (
            !value("quantity") ||
            !Number.isSafeInteger(Number(value("quantity"))) ||
            Number(value("quantity")) < 1 || Number(value("quantity")) > 10000
          )
            err.quantity = "수량은 1부터 10,000 사이의 정수로 입력해 주세요."
          setErrors(err)
          if (Object.keys(err).length) {
            requestAnimationFrame(() =>
              dialog.current
                ?.querySelector<HTMLElement>('[aria-invalid="true"]')
                ?.focus(),
            )
            return
          }
          if (
            onSave({
              id: crypto.randomUUID(),
              name: value("name"),
              category: value("category") as Purchase["category"],
              date: value("date"),
              quantity: Number(value("quantity")),
              capacity: value("capacity"),
              store: value("store"),
              memo: value("memo"),
              source: "manual",
            })
          )
            onClose()
          else
            setErrors({
              save: "저장하지 못했어요. 브라우저 저장 공간 설정을 확인해 주세요.",
            })
        }}
        className="space-y-4"
      >
        {[
          { key: "name", label: "제품명", required: true },
          { key: "category", label: "카테고리", required: true },
          { key: "date", label: "구매일", required: true },
          { key: "quantity", label: "구매 수량", required: true },
          { key: "capacity", label: "제품 용량" },
          { key: "store", label: "구매처" },
          { key: "memo", label: "메모" },
        ].map((field) => (
          <div key={field.key}>
            <label
              htmlFor={field.key}
              className="block text-sm font-medium mb-1.5"
            >
              {field.label} {field.required ? "*" : "(선택)"}
            </label>
            {field.key === "category" ? (
              <select
                id={field.key}
                name={field.key}
                defaultValue=""
                required
                aria-invalid={!!errors[field.key]}
                aria-describedby={
                  errors[field.key] ? `${field.key}-error` : undefined
                }
              >
                <option value="">선택해 주세요</option>
                {categories.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            ) : (
              <input
                id={field.key}
                name={field.key}
                type={
                  field.key === "date"
                    ? "date"
                    : field.key === "quantity"
                      ? "number"
                      : "text"
                }
                defaultValue={
                  field.key === "date"
                    ? today()
                    : field.key === "quantity"
                      ? 1
                      : undefined
                }
                max={field.key === "date" ? today() : field.key === "quantity" ? 10000 : undefined}
                min={field.key === "quantity" ? 1 : field.key === "date" ? "1900-01-01" : undefined}
                step={field.key === "quantity" ? 1 : undefined}
                maxLength={field.key === "memo" ? 500 : 120}
                required={field.required}
                aria-invalid={!!errors[field.key]}
                aria-describedby={
                  errors[field.key] ? `${field.key}-error` : undefined
                }
                autoFocus={field.key === "name"}
              />
            )}
            {errors[field.key] && (
              <p
                id={`${field.key}-error`}
                className="text-xs text-coral mt-1"
                role="alert"
              >
                {errors[field.key]}
              </p>
            )}
          </div>
        ))}
        {errors.save && (
          <p role="alert" className="text-sm text-coral">
            {errors.save}
          </p>
        )}
        <button className="btn-primary w-full" type="submit">
          구매 기록 저장
        </button>
      </form>
    </dialog>
  )
}
