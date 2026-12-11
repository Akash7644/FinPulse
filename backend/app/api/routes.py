"""FastAPI route definitions for FinPulse."""

import logging
import os
from fastapi import APIRouter, HTTPException, status

from app.core.config import settings
from app.schemas.assessment import (
    AssessmentInput,
    ChatMessageRequest,
    ChatMessageResponse,
    PredictResponse,
    ReportRequest,
    ReportResponse,
    ValidationResponse,
)
from app.services.financial_service import (
    AIServiceUnavailableError,
    calculate_financial_metrics,
    final_features,
    generate_ai_report,
    generate_chat_reply,
    run_prediction,
)

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api")


@router.get("/health", tags=["Health"])
def health_check():
    """Return API, ML model, and AI configuration readiness."""
    gemini_configured = bool(os.getenv("GEMINI_API_KEY") or settings.GEMINI_API_KEY)
    return {
        "status": "ok",
        "service": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "model_loaded": bool(final_features),
        "feature_count": len(final_features),
        "ai_configured": gemini_configured,
    }


@router.post(
    "/assessment/validate",
    response_model=ValidationResponse,
    tags=["Assessment"],
)
def validate_assessment(payload: AssessmentInput) -> ValidationResponse:
    """Validate employee financial inputs and return calculated metrics."""
    metrics = calculate_financial_metrics(payload)
    return ValidationResponse(valid=True, metrics=metrics)


@router.post(
    "/assessment/predict",
    response_model=PredictResponse,
    tags=["Assessment"],
)
def predict_assessment(payload: AssessmentInput) -> PredictResponse:
    """Run the XGBoost financial health prediction pipeline."""
    try:
        prediction_result, metrics, employee_data = run_prediction(payload)
        return PredictResponse(
            prediction_result=prediction_result,
            metrics=metrics,
            model_features_payload=employee_data,
        )
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        ) from exc
    except Exception as exc:
        logger.exception("Prediction failed")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to complete financial health prediction.",
        ) from exc


@router.post(
    "/assessment/report",
    response_model=ReportResponse,
    tags=["Assessment"],
)
def create_assessment_report(payload: ReportRequest) -> ReportResponse:
    """Generate a personalized 6-section AI financial report using Gemini."""
    try:
        raw_markdown, sections, prediction_result, metrics = generate_ai_report(
            data=payload.assessment,
            prediction_result=payload.prediction_result,
        )
        return ReportResponse(
            raw_markdown=raw_markdown,
            sections=sections,
            prediction_result=prediction_result,
            metrics=metrics,
        )
    except AIServiceUnavailableError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc
    except Exception as exc:
        logger.exception("AI report generation failed")
        err_text = str(exc)
        if "429" in err_text or "RESOURCE_EXHAUSTED" in err_text or "quota" in err_text.lower():
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Gemini API rate limit or daily quota reached. Please wait a minute or switch GEMINI_MODEL in .env.",
            ) from exc
        reason = err_text.splitlines()[0][:180] if err_text else type(exc).__name__
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"AI report service error: {reason}",
        ) from exc


@router.post(
    "/chat/message",
    response_model=ChatMessageResponse,
    tags=["Chat"],
)
def send_chat_message(payload: ChatMessageRequest) -> ChatMessageResponse:
    """Answer a user question with full assessment, prediction, and report context."""
    try:
        reply = generate_chat_reply(
            message=payload.message,
            history=payload.history,
            assessment=payload.assessment,
            prediction_result=payload.prediction_result,
            report_markdown=payload.report_markdown,
        )
        return ChatMessageResponse(reply=reply)
    except AIServiceUnavailableError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc
    except Exception as exc:
        logger.exception("AI chat failed")
        err_text = str(exc)
        if "429" in err_text or "RESOURCE_EXHAUSTED" in err_text or "quota" in err_text.lower():
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Gemini API rate limit or daily quota reached. Please wait a minute or switch GEMINI_MODEL in .env.",
            ) from exc
        reason = err_text.splitlines()[0][:180] if err_text else type(exc).__name__
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"AI assistant service error: {reason}",
        ) from exc
