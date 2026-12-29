"""Strict request models matching the existing TypeScript command contract."""
from typing import Annotated, Literal, Union
from pydantic import BaseModel, ConfigDict, Field, StrictInt, StrictFloat, StrictStr

class StrictModel(BaseModel):
    model_config = ConfigDict(extra="forbid")

class CreateEncounter(StrictModel):
    preset: Literal["standard", "outside_scope"] = "standard"

class OptionAnswer(StrictModel):
    type: Literal["option"]
    optionId: Literal["yes", "no"]

class NumberAnswer(StrictModel):
    type: Literal["number"]
    value: StrictFloat | StrictInt

class UnknownAnswer(StrictModel):
    type: Literal["unknown"]

class SkipAnswer(StrictModel):
    type: Literal["skip"]

Answer = Annotated[Union[OptionAnswer, NumberAnswer, UnknownAnswer, SkipAnswer], Field(discriminator="type")]

class CommandBase(StrictModel):
    encounterId: StrictStr
    basedOnRevision: Annotated[StrictInt, Field(ge=1)]

class AnswerQuestion(CommandBase):
    type: Literal["answer_question"]
    questionId: StrictStr
    answer: Answer

class RecordFinding(CommandBase):
    type: Literal["record_finding"]
    findingId: StrictStr
    state: Literal["present", "absent", "unknown"]

class WithdrawFinding(CommandBase):
    type: Literal["withdraw_finding"]
    findingId: StrictStr

class ResumeDifferential(CommandBase):
    type: Literal["resume_differential"]
    acknowledgedSignIds: list[StrictStr]

Command = Annotated[Union[AnswerQuestion, RecordFinding, WithdrawFinding, ResumeDifferential], Field(discriminator="type")]
