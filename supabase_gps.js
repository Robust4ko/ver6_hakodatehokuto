// 避難訓練のGPSログをSupabaseへ保存する。
// 接続先と公開用キー、匿名認証処理は supabase_reports.js のものを共用する。
async function saveGpsTrainingLog(training) {
  const idPattern = /^training-\d{14}-[a-z0-9]{6}$/;
  if (!training || !["with_app", "without_app"].includes(training.trainingMethod) || !idPattern.test(training.trainingId) ||
      !Number.isFinite(training.elapsedSeconds) || training.elapsedSeconds < 0 ||
      !Number.isFinite(training.distanceMeters) || training.distanceMeters < 0 ||
      !Array.isArray(training.points) || training.points.length < 1 ||
      training.points.length > 10000) {
    throw new Error("invalid_gps_training");
  }

  const points = training.points.map((point, index) => {
    if (!Number.isFinite(point.latitude) || Math.abs(point.latitude) > 90 ||
        !Number.isFinite(point.longitude) || Math.abs(point.longitude) > 180 ||
        !Number.isFinite(point.timestamp)) {
      throw new Error("invalid_gps_training_point");
    }
    return {
      point_index: index + 1,
      recorded_at: new Date(point.timestamp).toISOString(),
      latitude: point.latitude,
      longitude: point.longitude,
      accuracy_m: Number.isFinite(point.accuracy) ? point.accuracy : null,
      altitude_m: Number.isFinite(point.altitude) ? point.altitude : null,
      heading_deg: Number.isFinite(point.heading) ? point.heading : null,
      speed_mps: Number.isFinite(point.speed) ? point.speed : null,
    };
  });

  await ensureCommunitySession();
  const client = getCommunitySupabaseClient();
  const parameters = {
    p_training_method: training.trainingMethod,
    p_training_id: training.trainingId,
    p_started_at: training.startedAt,
    p_ended_at: training.endedAt,
    p_elapsed_seconds: Math.round(training.elapsedSeconds),
    p_distance_m: training.distanceMeters,
    p_points: points,
  };
  const contactEmail = typeof training.contactEmail === "string" ? training.contactEmail.trim() : null;
  if (contactEmail && !isValidGpsTrainingContactEmail(contactEmail)) throw new Error("invalid_gps_training_email");
  if (training.survey) {
    parameters.p_survey = training.survey;
    parameters.p_email = contactEmail;
  }
  const { error } = await client.rpc(training.survey
    ? "save_gps_training_survey_v3"
    : "save_gps_training_with_method", parameters);
  if (error) {
    if (error.code === "PGRST202") throw new Error("gps_training_setup_required");
    throw new Error("gps_training_save_rejected");
  }
}

// 謝金の連絡先。入力値をログや端末の永続領域へ保存しない。
function isValidGpsTrainingContactEmail(value) {
  return typeof value === "string" && value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

// 避難訓練後の短い選択式アンケートを、GPS記録と同じ訓練番号で保存する。
async function saveGpsTrainingFeedback(feedback) {
  const idPattern = /^training-\d{14}-[a-z0-9]{6}$/;
  const scoreKeys = [
    "destinationClarity",
    "routeClarity",
    "unfamiliarAreaConfidence",
    "anxietyReduction",
    "disasterUseIntention",
  ];
  if (!feedback || !idPattern.test(feedback.trainingId) ||
      scoreKeys.some((key) => !Number.isInteger(feedback[key]) || feedback[key] < 1 || feedback[key] > 5)) {
    throw new Error("invalid_gps_training_feedback");
  }

  const contactEmail = typeof feedback.contactEmail === "string" ? feedback.contactEmail.trim() : null;
  if (contactEmail && !isValidGpsTrainingContactEmail(contactEmail)) throw new Error("invalid_gps_training_email");
  await ensureCommunitySession();
  const client = getCommunitySupabaseClient();
  const parameters = {
    p_training_id: feedback.trainingId,
    p_destination_clarity: feedback.destinationClarity,
    p_route_clarity: feedback.routeClarity,
    p_unfamiliar_area_confidence: feedback.unfamiliarAreaConfidence,
    p_anxiety_reduction: feedback.anxietyReduction,
    p_disaster_use_intention: feedback.disasterUseIntention,
  };
  if (contactEmail) parameters.p_email = contactEmail;
  const { error } = await client.rpc(contactEmail
    ? "save_gps_training_feedback_with_contact"
    : "save_gps_training_feedback_v2", parameters);
  if (error) throw new Error("gps_training_feedback_save_rejected");
}
