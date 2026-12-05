// ver4.1：JA/ENトグル + 二段フッター対応 + ボタン見た目分離 + name_en 将来対応（未定義は name をコピー）
// SVGアイコン / 欠け対策 / 当たり判定最適化 / 700m→500mフォールバック
// ポップアップは足元一致＋★アイコン高さに応じて自動オフセット（lift）
















/* ========== グローバル ========== */
let map;
let directionsService;
let directionsRenderer;
let distanceMatrixService;
let startMarker = null;
let destinations = [];   // { name, name_en?, location:{lat,lng} }
let destinationsReady = false;
let pendingEvacuationStart = null;
let evacuationSearchRequestId = 0;
let currentLocationRequestId = 0;
let latestDestination = null;
















let appMode = "evacuation";
const IS_BUILDING_ADMIN_VIEW =
  new URLSearchParams(window.location.search).get("admin") === "1";
const IS_TRAINING_DEMO_VIEW =
  new URLSearchParams(window.location.search).get("training_demo") === "1";
const TRAINING_DEMO_START_LOCATION = { lat: 41.7739, lng: 140.7266 };
let isSelectingBuildingLocation = false;
let buildingLocation = null;
let buildingLocationMarker = null;
let reportMarker = null; // 投稿対象の仮ピン（保存しない）
let communityReportMarkers = []; // Supabaseに保存済みの投稿地点
let communityReportInfoWindow = null;
let touristSpots = [];
let touristSpotMarkers = [];
let touristSpotInfoWindow = null;
let activeTouristCategory = "all";
let communityCurrentUserId = null;
let reportDraft = null; // 確認中の地点・回答。投稿するまではページ内だけで保持する。
let reportSubmitState = "idle"; // idle / sending / success / error / uncertain
let reportSubmitPayload = null; // 通信結果が不明な場合も同じID・内容で再試行する。
















let infoWindow = null;
let lastDistanceMeters = null;
let lastDurationText = null;
// 選択中の方法と、記録開始時に確定した方法を分けて保持する。
let gpsTrainingMethod = null; // with_app / without_app
let gpsTrainingSessionMethod = null;
let gpsTrainingMethodCallback = null;
let gpsTrainingSurveyPreview = null;
let gpsTrainingWatchId = null;
let gpsTrainingTimerId = null;
let gpsTrainingStartedAt = null;
let gpsTrainingSessionConsent = null; // この訓練で確認した説明の版・同意日時（ページ内だけで保持）。
let gpsTrainingContinuationConsent = null; // 自力避難から続く1回に限り、最初の同意を使う。
let gpsTrainingStoppedAt = null;
let gpsTrainingPoints = [];
let gpsTrainingDistanceMeters = 0;
let gpsTrainingPolyline = null;
let gpsTrainingMarker = null;
let gpsTrainingAccuracyCircle = null;
let gpsTrainingDisplayHeading = null;
const GPS_TRAINING_RECENTER_DELAY_MS = 8000;
let gpsTrainingCameraPaused = false;
let gpsTrainingMapDragging = false;
let gpsTrainingMapPinching = false;
let gpsTrainingRecenterTimer = null;
let gpsTrainingHeadingSamples = [];
let gpsTrainingDeviceHeading = null;
let gpsTrainingOrientationListening = false;
let gpsTrainingLastMovementHeadingAt = 0;
let gpsTrainingSessionId = "";
let gpsTrainingStatusKey = "gps_training_idle";
let gpsTrainingStatusVars = {};
let gpsTrainingDatabaseState = "idle";
let gpsTrainingWakeLock = null;
let gpsTrainingRoutePath = [];
let gpsTrainingRouteRemainingMeters = [];
let gpsTrainingRouteDestination = null;
const GPS_TRAINING_REROUTE_DISTANCE_METERS = 30;
const GPS_TRAINING_REROUTE_REQUIRED_SAMPLES = 2;
const GPS_TRAINING_REROUTE_COOLDOWN_MS = 15000;
let gpsTrainingRerouteSampleCount = 0;
let gpsTrainingLastRerouteAt = 0;
let gpsTrainingRerouteInProgress = false;
const GPS_TRAINING_ARRIVAL_DISTANCE_METERS = 20;
const GPS_TRAINING_ARRIVAL_MAX_ACCURACY_METERS = 25;
const GPS_TRAINING_ARRIVAL_REQUIRED_SAMPLES = 3;
const GPS_TRAINING_ARRIVAL_SNOOZE_MS = 30000;
let gpsTrainingArrivalSampleCount = 0;
let gpsTrainingArrivalSnoozeUntil = 0;
let gpsTrainingDemoTimerId = null;
let gpsTrainingDemoCursor = 0;
let gpsTrainingIsDemo = false;
















const PRIMARY_RADIUS_M = 700;
const FALLBACK_RADIUS_M = 500;
const DESTINATION_LIMIT = 25;
const USER_BUILDINGS_KEY = "userAddedBuildings";
















/* ========== i18n ========== */
const I18N = {
  ja: {
    go_here: "ここに行く",
    need_start: "出発地点が未設定です。地図をタップするか「現在地から避難」を押してください。",
    rerun_fallback: "候補が多すぎるため、{radius}m で再検索します…",
    too_many_limit: "候補が非常に多いため、近い {limit} 件で評価します…",
    none_in_radius: "{radius}m以内に避難場所がありません。",
    destinations_loading: "避難先データを読み込んでいます。経路を自動表示するまでお待ちください。",
    route_error: "経路描画エラー: {status}",
    error_status: "エラー: {status}",
    nearest_fmt: "{name}（{meters} m、約 {duration}）",
    nearest_fmt_with_type: "{name}［{type}］（{meters} m、約 {duration}）",
    drawing_fmt: "{name} へ経路を表示中…",
    // UIラベル
    header_title: "津波避難支援アプリ 逃げるーと",
    header_subtext: "📍 地図をクリックすると避難経路を表示します",
    header_report_subtext: "📍 投稿する地点をタップしてください",
    header_tourism_subtext: "📍 函館の主な観光地を地図で確認します",
    header_training_subtext: "📍 経路を選び、避難訓練を開始してください",
    info_title: "最短の避難先：",
    info_hint: "クリックして確認してください",
    btn_use_current: "現在地から避難",
    btn_open_gmaps: "Googleマップで開く",
    mode_evacuate: "避難する",
    mode_report: "地域情報を投稿",
    mode_tourism: "観光マップ",
    welcome_help: "使い方を表示",
    welcome_eyebrow: "TSUNAMI EVACUATION SUPPORT",
    welcome_title: "『逃げるーと』を使ってみよう！",
    welcome_intro: "突然の津波でも、今いる場所から逃げる道がすぐわかる。",
    welcome_modes_label: "4つのモード",
    welcome_evacuation_title: "避難する",
    welcome_evacuation_text: "出発地点を選ぶと、近くの避難先と徒歩経路を表示します。",
    welcome_report_title: "地域情報を投稿",
    welcome_report_text: "まちで気づいた道路の情報を、地図上の地点に投稿できます。",
    welcome_tourism_title: "観光マップ",
    welcome_tourism_text: "函館の観光地を種類ごとに探せます。",
    welcome_training_title: "避難訓練を始める",
    welcome_experience_title: "アプリを体験する",
    welcome_training_text: "避難体験・アンケートのみの方もこちら。",
    welcome_start: "地図を開く",
    welcome_reopen_hint: "この案内は右上の「？」からいつでも確認できます。",
    tourism_filter_all: "すべて",
    tourism_filter_history: "歴史・文化",
    tourism_filter_scenery: "景観・街歩き",
    tourism_filter_shopping: "買い物・グルメ",
    tourism_filter_nature: "自然・体験",
    tourism_legend_title: "観光地マーカー",
    tourism_marker_label: "観光地",
    tourism_popup_area: "エリア",
    tourism_popup_category: "種類",
    tourism_popup_official: "函館市公式観光サイトで見る",
    tourism_popup_google_maps: "Googleマップで開く",
    tourism_popup_find_evacuation: "この場所から避難先を探す",
    tourism_load_error: "観光地データを読み込めませんでした。",
    report_question: "津波避難時、この地点付近の道を使いたいですか？",
    report_note: "「投稿する」を押すと、地点・回答・理由・条件・コメントを保存します。",
    report_comment: "補足コメント",
    report_reasons: "理由",
    report_reasons_label: "理由（任意・複数選択可）",
    report_no_reasons: "未選択",
    report_conditions: "利用したい条件",
    report_conditions_label: "利用したい条件（任意・複数選択可）",
    report_no_conditions: "未選択",
    report_condition_daylight: "明るい時間帯なら",
    report_condition_not_crowded: "混雑していなければ",
    report_condition_not_flooded: "冠水していなければ",
    report_condition_no_obstacles: "障害物がなければ",
    report_condition_companion_support: "同行者の支援があれば",
    report_condition_other: "その他",
    report_reason_road_width: "道幅",
    report_reason_surface: "段差・路面",
    report_reason_slope: "坂道",
    report_reason_visibility: "見通し",
    report_reason_congestion: "混雑",
    report_reason_other: "その他",
    report_reason_wide_road: "道幅が広い",
    report_reason_smooth_surface: "段差が少なく、路面が歩きやすい",
    report_reason_gentle_slope: "坂が緩やか",
    report_reason_good_visibility: "見通しがよい",
    report_reason_low_congestion: "混雑が少ない",
    report_reason_narrow_road: "道幅が狭い",
    report_reason_uneven_surface: "段差や路面の凹凸がある",
    report_reason_steep_slope: "坂が急",
    report_reason_poor_visibility: "見通しが悪い",
    report_reason_high_congestion: "混雑が多い",
    report_comment_label: "補足コメント（任意・500文字まで）",
    report_comment_placeholder: "例：道幅が狭く、すれ違いにくい場所があります。",
    report_no_comment: "なし",
    report_submit: "投稿する",
    report_sending: "送信中…",
    report_sent: "投稿済み",
    report_retry: "再試行する",
    report_success: "投稿を保存しました。ご協力ありがとうございます。",
    report_failed: "保存できませんでした。回答は残っています。時間をおいて再試行してください。",
    report_uncertain: "通信が途切れ、保存結果を確認できませんでした。「再試行する」で同じ投稿を重複させずに再送できます。",
    report_close: "閉じる",
    report_location: "投稿対象の地点（仮）",
    report_unselected: "回答を選んでください。",
    report_selected: "選択した回答：{answer}",
    report_review: "内容を確認",
    report_review_title: "投稿内容の確認",
    report_review_location: "地点（緯度・経度）",
    report_review_answer: "回答",
    report_edit: "修正する",
    report_use: "使いたい",
    report_depends: "状況による",
    report_avoid: "できれば避けたい",
    report_cancel: "キャンセル",
    report_saved_marker: "投稿地点：{answer}",
    report_popup_title: "この地点の投稿",
    report_popup_answer: "回答",
    report_vote_title: "この投稿を評価",
    report_vote_agree: "賛成 {count}",
    report_vote_disagree: "反対 {count}",
    report_vote_loading: "評価を読み込み中…",
    report_vote_saving: "保存中…",
    report_vote_failed: "評価を保存できませんでした。",
    report_vote_hint: "同じ評価を再度押すと取り消せます。",
    report_owner_edit: "この投稿を編集",
    report_update: "変更を保存",
    report_update_saving: "保存中…",
    report_update_failed: "変更を保存できませんでした。",
    report_delete: "この投稿を削除",
    report_delete_confirm: "この投稿を削除しますか？元に戻せません。",
    report_delete_deleting: "削除中…",
    report_delete_failed: "投稿を削除できませんでした。",
    report_legend_title: "投稿マーカー",
    report_refresh: "最新の投稿を更新",
    report_refreshing: "更新中…",
    report_refresh_done: "投稿マーカーを更新しました（{count}件）。",
    report_refresh_failed: "投稿マーカーを更新できませんでした。",
    building_list_title: "避難先一覧",
    building_list_count: "{count}件の避難先",
    building_list_filtered_count: "{visible} / {total}件の避難先",
    destination_filter_label: "種類で絞り込む",
    destination_filter_all: "すべて",
    destination_filter_user_added: "利用者が追加",
    destination_guide_title: "避難先の種類",
    destination_guide_tsunami_building: "オレンジ：津波から緊急的・一時的に避難する津波避難ビルです。",
    destination_guide_emergency: "青：津波に対応する指定緊急避難場所です。",
    destination_guide_shelter: "緑：指定避難所も兼ねる施設です。危険が去った後などに一定期間滞在できます。",
    destination_guide_shared: "紫：利用者が追加した、公式未確認の共有投稿です。",
    destination_guide_notice: "灰色：「区分確認中」の施設です。現行の公式情報との再確認が必要です。",
    destination_map_legend_title: "避難先マーカー",
    destination_marker_all: "避難先",
    destination_marker_shelter: "黄色の太枠：津波後も利用できる避難所",
    destination_guide_all_green: "緑：津波から避難するための避難先です。",
    destination_guide_shelter_border: "黄色の太枠：津波の危険が去った後も、指定避難所として一定期間滞在できる施設です。",
    building_type_tsunami_building: "津波避難ビル",
    building_type_emergency_place: "指定緊急避難場所",
    building_type_also_shelter: "指定避難所を兼ねる",
    building_type_review_needed: "区分確認中",
    building_list_official: "公式",
    building_list_local: "このブラウザで追加",
    building_list_shared: "共有投稿（公式未確認）",
    building_refresh: "共有情報を更新",
    building_refreshing: "更新中…",
    building_refresh_done: "共有避難ビルを更新しました（{count}件）。",
    building_refresh_failed: "共有情報を更新できませんでした。",
    building_list_show_map: "地図で見る",
    building_list_empty: "避難先がありません。",
    building_list_edit: "編集",
    building_list_edit_name: "施設名",
    building_list_save: "保存",
    building_list_edit_cancel: "キャンセル",
    building_list_name_required: "施設名を入力してください。",
    building_list_name_duplicate: "同じ施設名の避難先があります。",
    building_list_save_failed: "保存できませんでした。元の施設名に戻しました。",
    building_list_delete: "削除",
    building_list_delete_confirm: "「{name}」を削除しますか？",
    building_list_delete_failed: "削除を保存できませんでした。",
    building_form_title: "避難ビルの追加",
    building_form_tap_map_title: "地図をタップ",
    building_form_name: "施設名",
    building_form_name_placeholder: "例：○○市民会館",
    building_form_pick_location: "地図で位置を選ぶ",
    building_form_repick_location: "地図で位置を選び直す",
    building_form_cancel_location: "位置選択をやめる",
    building_form_location_unselected: "位置は未選択です。",
    building_form_location_selecting: "追加したい位置を地図上でタップしてください。",
    building_form_location_selected: "位置を選択しました。施設名を確認して「避難ビルを追加」を押してください。",
    building_form_add: "避難ビルを追加",
    building_form_marker_title: "追加する避難ビルの位置",
    building_form_name_required: "施設名を入力してください。",
    building_form_location_required: "「地図で位置を選ぶ」を押して、追加する位置を選んでください。",
    building_form_location_invalid: "緯度または経度の範囲が正しくありません。",
    building_form_duplicate: "同じ施設名、またはほぼ同じ位置の避難先があります。",
    building_form_saving: "共有データへ保存中…",
    building_form_save_failed: "共有データへの保存に失敗しました。入力を残しています。",
    building_form_saved: "{name}を共有避難ビルとして追加しました。",
    training_self_finish_kicker: "自力での避難体験",
    training_self_finish_title: "次はどうしますか？",
    training_self_finish_lead: "今回の記録を保存してから進みます。",
    training_self_finish_next: "次はアプリの案内で体験する",
    training_self_finish_next_note: "地図で避難先と経路を確認。\n案内に沿って歩きます。",
    training_self_finish_exit: "体験を終了する",
    training_self_finish_exit_note: "保存して、通常の避難マップに戻ります。",
    training_self_finish_saving: "保存しています。そのままお待ちください。",
    training_self_finish_error: "保存できませんでした。記録は残っています。通信状況を確認して、もう一度お選びください。",
    training_self_finish_no_points: "位置情報を取得できなかったため、この体験の記録は保存されません。次へ進むか、終了してください。",
    training_method_title: "避難体験をはじめよう！",
    training_method_lead: "参加方法を選んでください。",
    training_method_survey_only: "アンケートのみ",
    training_method_survey_only_note: "避難先と経路の表示を見て、アンケートに進みます。",
    training_survey_location_title: "まずは避難先を見てみよう",
    training_survey_location_intro: "地図で近くの避難先と経路を確認してから、アンケートに進みます。",
    training_survey_location_search: "現在地から避難先を探す",
    training_survey_location_wait: "現在地を確認しています…",
    training_survey_location_error: "現在地を取得できませんでした。函館の表示例で地図を確認できます。",
    training_survey_preview_example: "函館の表示例を見る",
    training_survey_preview_header: "付近の避難先を確認してみよう",
    training_survey_preview_example_header: "函館の表示例で避難先を確認してみよう",
    training_survey_preview_action: "アンケートに進む",
    training_survey_sent_title: "送信しました",
    training_survey_sent_return: "避難マップに戻る",
    training_method_with_app: "アプリで避難",
    training_method_with_app_note: "近くの避難先と経路を地図に表示します。",
    training_method_without_app: "自力で避難",
    training_method_without_app_note: "周囲の案内や標識がヒント。\n避難先は自分で探します。",
    training_method_back: "前の画面へ",
    training_method_save_first: "記録が残っています。先に「保存する」を押してください。",
    training_method_self_header: "GPSを記録しながら、自力で避難します",
    training_method_self_title: "自力で避難する",
    training_method_self_lead: "アプリの地図・避難先・経路は表示しません。周囲の案内や標識を頼りに、安全に歩いてください。",
    training_method_self_ready: "「避難訓練を開始」を押してから歩き始めてください。",
    training_method_self_active: "避難先に着いたら「訓練終了」を押してください。画面を開いたままにしてください。",
    training_method_self_finished: "次にアプリの案内を使うか、体験を終了するか選んでください。",
    training_method_self_saved: "今回の体験を保存しました。",
    training_method_self_idle: "自力で避難します。準備ができたら「避難訓練を開始」を押してください。",
    training_method_self_step: "周囲の案内・標識などを頼りに移動し、到着したら「訓練終了」を押してください。",
    training_method_self_stop: "次の体験に進むか、終了するか選んでください。",
    training_method_setup_required: "保存先の更新が必要です。研究担当者にお知らせください。",
    training_survey_load_failed: "避難訓練を読み込めませんでした。ページを再読み込みして、もう一度お試しください。",
    gps_training_title: "避難訓練",
    gps_training_description: "避難経路を表示してから訓練を開始してください。移動経路と時間を記録します。",
    gps_training_step_label_route: "1 / 3",
    gps_training_step_label_start: "2 / 3",
    gps_training_step_label_move: "訓練中",
    gps_training_step_label_save: "3 / 3",
    gps_training_step_label_saved: "完了",
    gps_training_step_label_demo_complete: "デモ完了",
    gps_training_step_route: "「現在地から避難」を押すか、地図をタップして出発地点を選んでください。",
    gps_training_step_start: "「避難訓練を開始」を押してください。",
    gps_training_step_move: "避難先へ移動し、到着したら\n「訓練終了」を押してください。",
    gps_training_step_save: "「保存する」を押すと訓練完了です。",
    gps_training_step_saved: "GPS記録を保存しました。",
    gps_training_step_demo_complete: "データは保存されません。",
    gps_training_id: "訓練番号",
    gps_training_started_at: "開始時刻",
    gps_training_ended_at: "終了時刻",
    gps_training_elapsed: "経過時間",
    gps_training_distance: "移動距離（概算）",
    gps_training_points: "記録地点",
    gps_training_route_remaining: "経路の残り（概算）",
    gps_training_start: "避難訓練を開始",
    gps_training_stop: "訓練終了",
















    gps_training_upload: "保存する",
    gps_training_idle: "出発地点を選び、避難経路を表示してください。",
    gps_training_active_title: "避難訓練中",
    gps_training_result_title: "訓練結果",
    gps_training_saved_title: "保存完了",
    gps_training_select_route: "先に地図上で出発地点を選び、避難経路を表示してください。",
    gps_training_demo_start: "この地点からデモ訓練を開始",
    gps_training_demo_location: "デモ上の現在地：函館駅周辺（浸水想定区域内）",
    gps_training_demo_recording: "デモ走行中です。GPSとデータベース保存は使用していません。",
    gps_training_demo_finished: "画面確認用デモが終了しました。データは保存されません。",
    gps_training_starting: "現在位置を確認しています。画面を開いたままお待ちください。",
    gps_training_recording: "GPSを記録中です（現在の精度：約±{accuracy}m）。",
    gps_training_finished: "記録を終了しました。かんたんなアンケートにご協力ください。",
    gps_training_arrival_title: "避難先に到着しましたか？",
    gps_training_arrival_lead: "周囲を確認し、避難先の建物または場所まで到着していれば訓練を終了してください。",
    gps_training_arrival_destination: "避難先",
    gps_training_arrival_confirm: "到着したので訓練を終了",
    gps_training_arrival_continue: "まだ到着していない",
    training_feedback_title: "アンケートのご協力をお願いします！",
    training_feedback_lead: "あてはまる数字を選んでください。",
    training_feedback_email_label: "メールアドレス",
    training_feedback_email_note: "メールアドレスは謝金の連絡・お渡しにのみ使用し、一般公開しません。",
    training_feedback_save: "記録と回答を保存する",
    training_feedback_skip: "回答せず記録だけ保存",
















    gps_training_uploading: "GPSログをデータベースへ保存しています。",
    gps_training_uploaded: "GPSログをデータベースへ保存しました。",
    gps_training_upload_failed: "データベースへ保存できませんでした。通信状態とSupabaseの設定を確認してください。",
    gps_training_unsupported: "このブラウザではGPS記録を利用できません。",
    gps_training_permission_denied: "位置情報の使用が許可されませんでした。ブラウザの設定を確認してください。",
    gps_training_unavailable: "現在位置を取得できませんでした。屋外で再度お試しください。",
    gps_training_timeout: "現在位置の取得に時間がかかっています。画面を開いたままお待ちください。",
    gps_training_error: "GPS記録中にエラーが発生しました。",
    gps_training_privacy: "位置情報と回答は、保存ボタンを押したときだけ送信されます。"
  },
  en: {
    go_here: "Go here",
    need_start: "No start point set. Tap the map or press “Evacuate from current location”.",
    rerun_fallback: "Too many candidates. Retrying with {radius} m…",
    too_many_limit: "Too many candidates. Evaluating the nearest {limit} only…",
    none_in_radius: "No shelters within {radius} m.",
    destinations_loading: "Loading evacuation destinations. The route will appear automatically.",
    route_error: "Route drawing error: {status}",
    error_status: "Error: {status}",
    nearest_fmt: "{name} ({meters} m, about {duration})",
    nearest_fmt_with_type: "{name} [{type}] ({meters} m, about {duration})",
    drawing_fmt: "Showing route to {name}…",
    // UI labels
    header_title: "NigeRoute | Tsunami Evacuation App",
    header_subtext: "📍 Tap the map for an evacuation route",
    header_report_subtext: "📍 Tap a location to report",
    header_tourism_subtext: "📍 View major tourist spots in Hakodate",
    header_training_subtext: "📍 Choose a route, then start evacuation training",
    info_title: "Nearest shelter:",
    info_hint: "Tap the map to start",
    btn_use_current: "Evacuate from current location",
    btn_open_gmaps: "Open in Google Maps",
    mode_evacuate: "Evacuate",
    mode_report: "Report info",
    mode_tourism: "Tourism map",
    welcome_help: "Show instructions",
    welcome_eyebrow: "TSUNAMI EVACUATION SUPPORT",
    welcome_title: "Try NigeRoute!",
    welcome_intro: "When a tsunami strikes, quickly find an evacuation route from where you are.",
    welcome_modes_label: "FOUR MODES",
    welcome_evacuation_title: "Evacuate",
    welcome_evacuation_text: "Choose a starting point to see a nearby evacuation destination and walking route.",
    welcome_report_title: "Report local info",
    welcome_report_text: "Share road information you notice around town at a point on the map.",
    welcome_tourism_title: "Tourism map",
    welcome_tourism_text: "Browse major tourist spots in Hakodate by category.",
    welcome_training_title: "Start evacuation training",
    welcome_experience_title: "Try the app",
    welcome_training_text: "Start a drill or answer the survey only.",
    welcome_start: "Open the map",
    welcome_reopen_hint: "You can open this guide again anytime from the “?” button.",
    tourism_filter_all: "All",
    tourism_filter_history: "History & culture",
    tourism_filter_scenery: "Scenery & walking",
    tourism_filter_shopping: "Shopping & food",
    tourism_filter_nature: "Nature & leisure",
    tourism_legend_title: "Tourist spot markers",
    tourism_marker_label: "Tourist spot",
    tourism_popup_area: "Area",
    tourism_popup_category: "Category",
    tourism_popup_official: "View on the official Hakodate tourism site",
    tourism_popup_google_maps: "Open in Google Maps",
    tourism_popup_find_evacuation: "Find an evacuation destination from here",
    tourism_load_error: "Could not load tourist spot data.",
    report_question: "Would you want to use the roads near this point during a tsunami evacuation?",
    report_note: "Press Submit to save this location, answer, reasons, conditions and comment.",
    report_comment: "Additional comment",
    report_reasons: "Reasons",
    report_reasons_label: "Reasons (optional, select all that apply)",
    report_no_reasons: "None selected",
    report_conditions: "Conditions for using this road",
    report_conditions_label: "Conditions (optional, select all that apply)",
    report_no_conditions: "None selected",
    report_condition_daylight: "During daylight",
    report_condition_not_crowded: "If not crowded",
    report_condition_not_flooded: "If not flooded",
    report_condition_no_obstacles: "If there are no obstacles",
    report_condition_companion_support: "With support from a companion",
    report_condition_other: "Other",
    report_reason_road_width: "Road width",
    report_reason_surface: "Steps / road surface",
    report_reason_slope: "Slope",
    report_reason_visibility: "Visibility",
    report_reason_congestion: "Crowding",
    report_reason_other: "Other",
    report_reason_wide_road: "Wide road",
    report_reason_smooth_surface: "Few steps and easy-to-walk surface",
    report_reason_gentle_slope: "Gentle slope",
    report_reason_good_visibility: "Good visibility",
    report_reason_low_congestion: "Less crowded",
    report_reason_narrow_road: "Narrow road",
    report_reason_uneven_surface: "Steps or uneven surface",
    report_reason_steep_slope: "Steep slope",
    report_reason_poor_visibility: "Poor visibility",
    report_reason_high_congestion: "More crowded",
    report_comment_label: "Additional comment (optional, up to 500 characters)",
    report_comment_placeholder: "Example: Parts of the road are too narrow to pass others easily.",
    report_no_comment: "None",
    report_submit: "Submit",
    report_sending: "Sending…",
    report_sent: "Submitted",
    report_retry: "Retry",
    report_success: "Your report has been saved. Thank you.",
    report_failed: "Could not save your report. Your answer is retained. Please try again later.",
    report_uncertain: "The connection was interrupted, so saving could not be confirmed. Retry to resend the same report without duplicating it.",
    report_close: "Close",
    report_location: "Temporary report location",
    report_unselected: "Please select an answer.",
    report_selected: "Selected answer: {answer}",
    report_review: "Review details",
    report_review_title: "Review your report",
    report_review_location: "Location (latitude, longitude)",
    report_review_answer: "Answer",
    report_edit: "Edit answer",
    report_use: "I would use them",
    report_depends: "It depends",
    report_avoid: "I would prefer to avoid them",
    report_cancel: "Cancel",
    report_saved_marker: "Reported location: {answer}",
    report_popup_title: "Report at this location",
    report_popup_answer: "Answer",
    report_vote_title: "Rate this report",
    report_vote_agree: "Agree {count}",
    report_vote_disagree: "Disagree {count}",
    report_vote_loading: "Loading ratings…",
    report_vote_saving: "Saving…",
    report_vote_failed: "Could not save your rating.",
    report_vote_hint: "Select the same rating again to remove it.",
    report_owner_edit: "Edit this report",
    report_update: "Save changes",
    report_update_saving: "Saving…",
    report_update_failed: "Could not save the changes.",
    report_delete: "Delete this report",
    report_delete_confirm: "Delete this report? This cannot be undone.",
    report_delete_deleting: "Deleting…",
    report_delete_failed: "Could not delete the report.",
    report_legend_title: "Report markers",
    report_refresh: "Refresh latest reports",
    report_refreshing: "Refreshing…",
    report_refresh_done: "Report markers updated ({count}).",
    report_refresh_failed: "Could not refresh report markers.",
    building_list_title: "Evacuation list",
    building_list_count: "{count} evacuation destinations",
    building_list_filtered_count: "{visible} of {total} evacuation destinations",
    destination_filter_label: "Filter by type",
    destination_filter_all: "All",
    destination_filter_user_added: "User-added",
    destination_guide_title: "Types of evacuation destination",
    destination_guide_tsunami_building: "Orange: A tsunami evacuation building for urgent, temporary escape from a tsunami.",
    destination_guide_emergency: "Blue: A designated emergency evacuation place for tsunami evacuation.",
    destination_guide_shelter: "Green: A facility that also serves as a designated shelter for a period after the immediate danger has passed.",
    destination_guide_shared: "Purple: A user-added shared submission that has not been officially verified.",
    destination_guide_notice: "Gray: Classification under review. Current official information still needs to be confirmed.",
    destination_map_legend_title: "Evacuation markers",
    destination_marker_all: "Evacuation destination",
    destination_marker_shelter: "Yellow border: shelter available after the tsunami",
    destination_guide_all_green: "Green: an evacuation destination for escaping a tsunami.",
    destination_guide_shelter_border: "Yellow border: a designated shelter where people can stay after the tsunami danger has passed.",
    building_type_tsunami_building: "Tsunami evacuation building",
    building_type_emergency_place: "Designated emergency evacuation place",
    building_type_also_shelter: "Also a designated shelter",
    building_type_review_needed: "Classification under review",
    building_list_official: "Official",
    building_list_local: "Added in this browser",
    building_list_shared: "Shared submission (not officially verified)",
    building_refresh: "Refresh shared data",
    building_refreshing: "Refreshing…",
    building_refresh_done: "Shared evacuation buildings updated ({count}).",
    building_refresh_failed: "Could not refresh shared data.",
    building_list_show_map: "View on map",
    building_list_empty: "No evacuation destinations found.",
    building_list_edit: "Edit",
    building_list_edit_name: "Facility name",
    building_list_save: "Save",
    building_list_edit_cancel: "Cancel",
    building_list_name_required: "Enter a facility name.",
    building_list_name_duplicate: "A destination with the same name already exists.",
    building_list_save_failed: "Could not save. The original name has been restored.",
    building_list_delete: "Delete",
    building_list_delete_confirm: "Delete “{name}”?",
    building_list_delete_failed: "Could not save the deletion.",
    building_form_title: "Add an evacuation building",
    building_form_tap_map_title: "Tap the map",
    building_form_name: "Facility name",
    building_form_name_placeholder: "Example: Community Center",
    building_form_pick_location: "Choose location on map",
    building_form_repick_location: "Choose another location",
    building_form_cancel_location: "Cancel location selection",
    building_form_location_unselected: "No location selected.",
    building_form_location_selecting: "Tap the map where you want to add the building.",
    building_form_location_selected: "Location selected. Check the facility name and press “Add evacuation building”.",
    building_form_add: "Add evacuation building",
    building_form_marker_title: "Location of the evacuation building to add",
    building_form_name_required: "Enter a facility name.",
    building_form_location_required: "Press “Choose location on map” and select the location to add.",
    building_form_location_invalid: "The latitude or longitude is outside the valid range.",
    building_form_duplicate: "A destination with the same name or nearly the same location already exists.",
    building_form_saving: "Saving to shared data…",
    building_form_save_failed: "Could not save to shared data. Your input has been retained.",
    building_form_saved: "{name} was added as a shared evacuation building.",
    training_self_finish_kicker: "WITHOUT APP GUIDANCE",
    training_self_finish_title: "What would you like to do next?",
    training_self_finish_lead: "Your record will be saved before you continue.",
    training_self_finish_next: "Try app guidance next",
    training_self_finish_next_note: "Walk with the destination and route shown on the map.",
    training_self_finish_exit: "Finish the experience",
    training_self_finish_exit_note: "Save and return to the evacuation map.",
    training_self_finish_saving: "Saving. Please wait.",
    training_self_finish_error: "Could not save. Your record is still here. Check your connection and select an option again.",
    training_self_finish_no_points: "No location was recorded, so this trial cannot be saved. You can continue or finish.",
    training_method_title: "Try an evacuation walk!",
    training_method_lead: "How would you like to take part?",
    training_method_survey_only: "Answer the survey only",
    training_method_survey_only_note: "See an example evacuation route, then answer the survey.",
    training_survey_location_title: "Find an evacuation destination",
    training_survey_location_intro: "See a nearby destination and route on the map, then continue to the survey.",
    training_survey_location_search: "Find a destination from my location",
    training_survey_location_wait: "Finding your location…",
    training_survey_location_error: "We could not get your location. You can still view the Hakodate example.",
    training_survey_preview_example: "View the Hakodate example",
    training_survey_preview_header: "Check where you could evacuate nearby",
    training_survey_preview_example_header: "Explore the Hakodate evacuation example",
    training_survey_preview_action: "Continue to the survey",
    training_survey_sent_title: "Responses sent",
    training_survey_sent_return: "Return to the evacuation map",
    training_method_with_app: "Follow the app",
    training_method_with_app_note: "See the destination and route on the map.",
    training_method_without_app: "Find your own way",
    training_method_without_app_note: "Use signs to find an evacuation spot.",
    training_method_back: "Back",
    training_method_save_first: "You have an unsaved record. Select Save before starting another trial.",
    training_method_self_header: "Evacuate independently while GPS is recorded",
    training_method_self_title: "Evacuate without app guidance",
    training_method_self_lead: "The app's map, destinations and routes are hidden. Walk safely using signs and information around you.",
    training_method_self_ready: "Select Start evacuation training before you begin walking.",
    training_method_self_active: "Keep this screen open. When you arrive, select End training.",
    training_method_self_finished: "Choose whether to try app guidance next or finish.",
    training_method_self_saved: "Your trial has been saved.",
    training_method_self_idle: "No app guidance. When ready, select Start evacuation training.",
    training_method_self_step: "Use signs and information around you. When you arrive, select End training.",
    training_method_self_stop: "Choose another trial or finish.",
    training_method_setup_required: "The database needs an update. Please contact the research team.",
    training_survey_load_failed: "Could not load the evacuation drill. Reload the page and try again.",
    gps_training_title: "Evacuation training",
    gps_training_description: "Display an evacuation route, then start training. Your route and time will be recorded.",
    gps_training_step_label_route: "1 / 3",
    gps_training_step_label_start: "2 / 3",
    gps_training_step_label_move: "TRAINING",
    gps_training_step_label_save: "3 / 3",
    gps_training_step_label_saved: "COMPLETE",
    gps_training_step_label_demo_complete: "DEMO COMPLETE",
    gps_training_step_route: "Tap “Evacuate from current location” or tap the map to choose a starting point.",
    gps_training_step_start: "Tap Start evacuation training.",
    gps_training_step_move: "Move to the destination.\nWhen you arrive, tap End training.",
    gps_training_step_save: "Tap Save to complete the training.",
    gps_training_step_saved: "Your GPS record has been saved.",
    gps_training_step_demo_complete: "No data was saved.",
    gps_training_id: "Training ID",
    gps_training_started_at: "Started at",
    gps_training_ended_at: "Ended at",
    gps_training_elapsed: "Elapsed time",
    gps_training_distance: "Distance (estimate)",
    gps_training_points: "Recorded points",
    gps_training_route_remaining: "Route remaining (estimate)",
    gps_training_start: "Start evacuation training",
    gps_training_stop: "End training",
















    gps_training_upload: "Save",
    gps_training_idle: "Choose a start point and display an evacuation route first.",
    gps_training_active_title: "Evacuation training in progress",
    gps_training_result_title: "Training results",
    gps_training_saved_title: "Saved",
    gps_training_select_route: "Choose a start point and display an evacuation route first.",
    gps_training_demo_start: "Start demo training from this point",
    gps_training_demo_location: "Demo location: Hakodate Station area (tsunami inundation zone).",
    gps_training_demo_recording: "Demo in progress. GPS and database saving are not being used.",
    gps_training_demo_finished: "The preview demo has finished. No data was saved.",
    gps_training_starting: "Finding your current location. Keep this screen open.",
    gps_training_recording: "Recording GPS (current accuracy: about ±{accuracy} m).",
    gps_training_finished: "Recording finished. Please answer a short survey.",
    gps_training_arrival_title: "Have you arrived at the evacuation destination?",
    gps_training_arrival_lead: "Check your surroundings. End the training only after reaching the building or designated area.",
    gps_training_arrival_destination: "Destination",
    gps_training_arrival_confirm: "I have arrived — end training",
    gps_training_arrival_continue: "Not there yet",
    training_feedback_title: "Quick survey",
    training_feedback_lead: "Select the number that best matches your experience.",
    training_feedback_email_label: "Email address",
    training_feedback_email_note: "Your email is used only to contact you about and deliver the reward. It is not made public.",
    training_feedback_save: "Save log and answers",
    training_feedback_skip: "Save only the log",
















    gps_training_uploading: "Saving the GPS log to the database.",
    gps_training_uploaded: "The GPS log was saved to the database.",
    gps_training_upload_failed: "The GPS log could not be saved. Check the connection and Supabase settings.",
    gps_training_unsupported: "GPS recording is not supported by this browser.",
    gps_training_permission_denied: "Location access was denied. Check your browser settings.",
    gps_training_unavailable: "Your current location is unavailable. Try again outdoors.",
    gps_training_timeout: "Location is taking longer to acquire. Keep this screen open.",
    gps_training_error: "An error occurred while recording GPS.",
    gps_training_privacy: "Location data and survey answers are sent only when you select a save option."
  }
};
















let LANG = (localStorage.getItem("lang") || ((navigator.language||"").startsWith("en") ? "en" : "ja"));
function setLanguage(lang) {
  LANG = (lang === "en") ? "en" : "ja";
  localStorage.setItem("lang", LANG);
  applyI18nToUI();
  if (document.getElementById("training-feedback-dialog")?.open) window.trainingSurvey?.render();
  if (document.getElementById("gps-training-arrival-dialog")?.open) renderGpsTrainingArrivalDialog();
}
window.setLanguage = setLanguage;
















function t(key, vars = {}) {
  const dict = I18N[LANG] || I18N.ja;
  let s = dict[key] || I18N.ja[key] || key;
  return s.replace(/\{(\w+)\}/g, (_, k) => (vars[k] ?? ""));
}
function fmtNum(n){ try { return new Intl.NumberFormat(LANG).format(n); } catch { return n; } }
function getDestinationTypeText(dest) {
  if (!dest || dest.markerType !== "building" || dest.source !== "official") return "";
  const labels = [];
  if (dest.evacuation_category === "tsunami_evacuation_building") {
    labels.push(t("building_type_tsunami_building"));
  } else if (dest.evacuation_category === "designated_emergency_place_tsunami") {
    labels.push(t("building_type_emergency_place"));
  }
  if (dest.is_designated_shelter === true) labels.push(t("building_type_also_shelter"));
  if (dest.classification_status === "review_needed") labels.push(t("building_type_review_needed"));
  return labels.join(" / ");
}
















function showNearestMessage(dest, meters, durationText) {
  const name = getDisplayNameFor(dest);
  const type = getDestinationTypeText(dest);
  const formatKey = type ? "nearest_fmt_with_type" : "nearest_fmt";
  displayMessage(t(formatKey, { name, type, meters: fmtNum(meters), duration: durationText }));
}




function applyI18nToUI(){
  document.documentElement.lang = LANG;
  document.querySelectorAll("[data-i18n]").forEach(el=>{
    const key = el.getAttribute("data-i18n");
    const txt = t(key);
    if (el.tagName === "INPUT" || el.tagName === "TEXTAREA") {
      el.setAttribute("placeholder", txt);
    } else {
      el.textContent = txt;
    }
  });
  window.trainingSurvey?.refreshDraftEntry();
  updateModeGuidance();
  updateReportSelection();
  updateBuildingLocationUI();
  renderBuildingList();
  updateTouristSpotLanguage();
  updateGpsTrainingUI();
  const btn = document.getElementById("lang-toggle");
  if (btn){
    btn.textContent = (LANG === "ja" ? "EN" : "日");
    btn.setAttribute("aria-label", LANG === "ja" ? "Switch to English" : "日本語に切り替え");
  }
  const helpBtn = document.getElementById("help-button");
  if (helpBtn) {
    helpBtn.setAttribute("aria-label", t("welcome_help"));
    helpBtn.setAttribute("title", t("welcome_help"));
  }
}
















function setupWelcomeDialog() {
  const dialog = document.getElementById("welcome-dialog");
  const helpButton = document.getElementById("help-button");
  const startButton = document.getElementById("welcome-start");
  const evacuationCardButton = document.getElementById("welcome-evacuation-start");
  const reportCardButton = document.getElementById("welcome-report-start");
  const tourismCardButton = document.getElementById("welcome-tourism-start");
  const trainingButton = document.getElementById("welcome-training-start");
  const title = document.getElementById("welcome-title");
  if (!dialog || !helpButton || !startButton || !evacuationCardButton ||
      !reportCardButton || !tourismCardButton || !trainingButton) return;
















  const openDialog = (isStartup = false) => {
    if (dialog.open) return;
    dialog.toggleAttribute("data-experience-only", isStartup && dialog.dataset.startupExperienceOnly === "true");
    window.trainingSurvey?.refreshDraftEntry();
    if (typeof dialog.showModal === "function") dialog.showModal();
    else dialog.setAttribute("open", "");
    window.requestAnimationFrame(() => title?.focus());
  };
  const closeDialog = () => {
    if (typeof dialog.close === "function") dialog.close();
    else dialog.removeAttribute("open");
  };
















  helpButton.addEventListener("click", () => openDialog());
  startButton.addEventListener("click", closeDialog);
  evacuationCardButton.addEventListener("click", () => {
    setAppMode("evacuation");
    closeDialog();
  });
  reportCardButton.addEventListener("click", () => {
    setAppMode("report");
    closeDialog();
  });
  tourismCardButton.addEventListener("click", () => {
    setAppMode("tourism");
    closeDialog();
  });
  trainingButton.addEventListener("click", () => {
    setAppMode("training");
    closeDialog();
  });
  openDialog(true);
}
















/* ========== Utils ========== */
function displayMessage(message) {
  const el = document.getElementById("nearest-destination");
  if (el) el.textContent = message;
}
















function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
















function getDistanceInMeters(loc1, loc2) {
  const R = 6371000;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(loc2.lat - loc1.lat);
  const dLng = toRad(loc2.lng - loc1.lng);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(loc1.lat)) *
      Math.cos(toRad(loc2.lat)) *
      Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}
















function collectCandidates(originLatLng, radiusMeters, sortByStraightDist = true) {
  const origin = { lat: originLatLng.lat(), lng: originLatLng.lng() };
  const withDist = destinations
    .map((dest) => {
      const d = getDistanceInMeters(origin, dest.location);
      return { ...dest, __straightDist: d };
    })
    .filter((x) => x.__straightDist <= radiusMeters);
















  if (sortByStraightDist) {
    withDist.sort((a, b) => a.__straightDist - b.__straightDist);
  }
  return withDist;
}
















// 表示名（LANGに応じてname / name_en）
function getDisplayNameFor(dest) {
  if (!dest) return "";
  const name = dest.name || "";
  const name_en = dest.name_en || name; // json未対応時は name を流用
  return (LANG === "en") ? (name_en || name) : name;
}
















/* ========== 地図初期化 ========== */
function initMap() {
  const center = { lat: 41.775271, lng: 140.7257441 };
















  map = new google.maps.Map(document.getElementById("map"), {
    zoom: 15,
    center: center,
    clickableIcons: false,
    mapTypeControl: false,
    renderingType: google.maps.RenderingType?.VECTOR,
    headingInteractionEnabled: false,
    tiltInteractionEnabled: false,
  });
















  // 初期i18n & トグル
  applyI18nToUI();
  const langBtn = document.getElementById("lang-toggle");
  if (langBtn){
    langBtn.addEventListener("click", () => {
      setLanguage(LANG === "ja" ? "en" : "ja");
      if (latestDestination && lastDistanceMeters != null && lastDurationText != null) {
        showNearestMessage(latestDestination, lastDistanceMeters, lastDurationText);
      }
    });
  }
  setupWelcomeDialog();
















  // 津波浸水想定域（GeoJSON）
  map.data.loadGeoJson("./tsunami.geojson");
  map.data.setStyle({
    fillColor: "#5c9ee7",
    fillOpacity: 0.3,
    strokeColor: "#5c9ee7",
    strokeWeight: 1,
    clickable: false,
  });
















  // 経路系サービス
  directionsService = new google.maps.DirectionsService();
  directionsRenderer = new google.maps.DirectionsRenderer();
  directionsRenderer.setMap(map);
















  // 距離行列
  distanceMatrixService = new google.maps.DistanceMatrixService();
















  // 避難先データと、ブラウザに保存した追加ビルをまとめて読み込む
  loadAllDestinations();
  loadCommunityReportMarkers();
  loadTouristSpots();
















  // 避難ビル追加フォームのボタンを有効にする
  setupBuildingForm();
  const destinationTypeFilter = document.getElementById("destination-type-filter");
  destinationTypeFilter?.addEventListener("change", renderBuildingList);
















  // 避難モード / 地域情報投稿モードを有効にする
  setupModeSwitch();
  setupTouristCategoryFilter();
  setupReportDialog();
  setupGpsTraining();
















  // 地図クリック
  map.addListener("click", (event) => {
    if (isSelectingBuildingLocation && appMode === "evacuation") {
      selectBuildingLocation(event.latLng);
      return;
    }
















    // 避難モード
    if (isEvacuationRouteMode()) {
      setStartPoint(event.latLng);
      return;
    }
















    // 地域情報投稿モード
    if (appMode === "report") {
      openReportQuestion(event.latLng);
















      return;
    }
















  });
}
















/* ========== データ読み込み ========== */
function loadDestinations() {
  fetch("./destinations.json?v=20260911-2")
    .then((r) => r.json())
    .then((data) => {
      destinations = data.map(d => ({
        ...d,
        name_en: d.name_en ?? d.name   // 将来移行のために同値で補完
      }));
      destinations.forEach((dest) => {
        addCustomMarker(dest.location, getDisplayNameFor(dest), "building", "official", dest);
      });
    })
    .catch((error) => displayMessage("避難ビルの読み込みエラー: " + error));
}
















function loadEvacPoints() {
  fetch("./evac_points.json")
    .then((r) => r.json())
    .then((data) => {
      data.forEach((point) => {
        const structured = {
          name: point.name,
          name_en: point.name_en ?? point.name,  // 同値で補完
          location: {
            lat: point.location?.lat ?? point.lat,
            lng: point.location?.lng ?? point.lng,
          },
        };
        destinations.push(structured);
        addCustomMarker(structured.location, getDisplayNameFor(structured), "point");
      });
    })
    .catch((error) => displayMessage("水平避難ポイントの読み込みエラー: " + error));
}
















/* ========== 観光地データとマーカー ========== */
function getTouristSpotText(spot, field) {
  if (!spot) return "";
  const japanese = spot[field] || "";
  const english = spot[field + "_en"] || japanese;
  return LANG === "en" ? english : japanese;
}
















function getTouristSpotIconUrl(spot) {
  const icons = {
    history_culture: "./tourist_spot_history.svg",
    scenery_walk: "./tourist_spot_scenery.svg",
    shopping_food: "./tourist_spot_shopping.svg",
    nature_leisure: "./tourist_spot_nature.svg",
  };
  return icons[spot?.category_group] || "./tourist_spot.svg";
}
















async function loadTouristSpots() {
  try {
    const response = await fetch("./tourist_spots.json?v=20261028-4");
    if (!response.ok) throw new Error("HTTP " + response.status);
    const data = await response.json();
    touristSpots = data.filter((spot) =>
      spot &&
      spot.location &&
      Number.isFinite(Number(spot.location.lat)) &&
      Number.isFinite(Number(spot.location.lng))
    );
















    touristSpotMarkers.forEach((marker) => marker.setMap(null));
    touristSpotMarkers = touristSpots.map((spot) => {
      const marker = new google.maps.Marker({
        position: {
          lat: Number(spot.location.lat),
          lng: Number(spot.location.lng),
        },
        map: appMode === "tourism" && touristSpotMatchesActiveCategory(spot) ? map : null,
        title: getTouristSpotText(spot, "name"),
        clickable: true,
        icon: {
          url: getTouristSpotIconUrl(spot),
          size: new google.maps.Size(32, 38),
          scaledSize: new google.maps.Size(32, 38),
          origin: new google.maps.Point(0, 0),
          anchor: new google.maps.Point(16, 36),
        },
        optimized: false,
        zIndex: 850,
      });
      marker.__touristSpot = spot;
      marker.addListener("click", () => {
        if (appMode === "tourism") openTouristSpotPopup(spot, marker);
      });
      return marker;
    });
    if (appMode === "tourism") fitTouristSpotsToMap();
  } catch (error) {
    console.error("観光地データの読み込みエラー:", error);
    if (appMode === "tourism") displayMessage(t("tourism_load_error"));
  }
}
















function setTouristSpotMarkersVisible(visible) {
  touristSpotMarkers.forEach((marker) => {
    const showMarker = visible && touristSpotMatchesActiveCategory(marker.__touristSpot);
    marker.setMap(showMarker ? map : null);
  });
  if (visible) {
    fitTouristSpotsToMap();
  } else {
    touristSpotInfoWindow?.close();
  }
}
















function fitTouristSpotsToMap() {
  if (!map || touristSpotMarkers.length === 0) return;
  const bounds = new google.maps.LatLngBounds();
  const visibleMarkers = touristSpotMarkers.filter((marker) => marker.getMap());
  if (visibleMarkers.length === 0) return;
  visibleMarkers.forEach((marker) => bounds.extend(marker.getPosition()));
  map.fitBounds(bounds, { top: 110, right: 35, bottom: 170, left: 35 });
}
















function touristSpotMatchesActiveCategory(spot) {
  return activeTouristCategory === "all" ||
    spot?.category_group === activeTouristCategory;
}
















function setTouristCategory(category) {
  const allowedCategories = [
    "all",
    "history_culture",
    "scenery_walk",
    "shopping_food",
    "nature_leisure",
  ];
  activeTouristCategory = allowedCategories.includes(category) ? category : "all";
  document.querySelectorAll(".tourism-category-button").forEach((button) => {
    const isActive = button.dataset.tourismCategory === activeTouristCategory;
    button.classList.toggle("active", isActive);
    button.setAttribute("aria-pressed", String(isActive));
  });
  touristSpotInfoWindow?.close();
  if (appMode === "tourism") setTouristSpotMarkersVisible(true);
}
















function setupTouristCategoryFilter() {
  document.querySelectorAll(".tourism-category-button").forEach((button) => {
    button.addEventListener("click", () => {
      setTouristCategory(button.dataset.tourismCategory || "all");
    });
  });
  setTouristCategory("all");
}
















function updateTouristSpotLanguage() {
  touristSpotMarkers.forEach((marker) => {
    marker.setTitle(getTouristSpotText(marker.__touristSpot, "name"));
  });
  touristSpotInfoWindow?.close();
}
















function openTouristSpotPopup(spot, marker) {
  const name = getTouristSpotText(spot, "name");
  const area = getTouristSpotText(spot, "area");
  const category = getTouristSpotText(spot, "category");
  const address = getTouristSpotText(spot, "address");
  const sourceUrl = /^https:\/\/www\.hakobura\.jp\//.test(spot.source_url || "")
    ? spot.source_url
    : "https://www.hakobura.jp/map";
  const destination = spot.location;
  const googleMapsUrl = "https://www.google.com/maps/dir/?api=1&destination=" +
    encodeURIComponent(destination.lat + "," + destination.lng) + "&travelmode=walking";
  const imageUrl = /^\.\/tourism_images\/[a-z0-9_-]+\.(?:webp|jpg)$/.test(spot.image_url || "")
    ? spot.image_url
    : "";
  const imageAlt = getTouristSpotText(spot, "image_alt") || name;
  const preserveFullImage = spot.image_fit === "contain";
  const photoHtml = imageUrl
    ? (preserveFullImage
      ? '<div style="display:flex;justify-content:center;align-items:center;background:#f3f4f6;border-radius:10px;margin:0 0 10px;overflow:hidden"><img src="' + escapeHtml(imageUrl) + '" alt="' + escapeHtml(imageAlt) + '" style="display:block;max-width:100%;max-height:260px;width:auto;height:auto" loading="lazy" decoding="async"></div>'
      : '<img src="' + escapeHtml(imageUrl) + '" alt="' + escapeHtml(imageAlt) + '" style="display:block;width:100%;aspect-ratio:16/9;object-fit:cover;border-radius:10px;margin:0 0 10px" loading="lazy" decoding="async">')
    : "";
  const headerContent = document.createElement("strong");
  headerContent.textContent = name;
  headerContent.style.fontSize = "1rem";
  headerContent.style.lineHeight = "1.35";
















  const content = document.createElement("div");
  content.style.maxWidth = "260px";
  content.style.lineHeight = "1.5";
  content.innerHTML = [
    photoHtml,
    '<div>' + escapeHtml(t("tourism_popup_area")) + ': ' + escapeHtml(area) + '</div>',
    '<div>' + escapeHtml(t("tourism_popup_category")) + ': ' + escapeHtml(category) + '</div>',
    '<div>' + escapeHtml(address) + '</div>',
    '<a href="' + escapeHtml(sourceUrl) + '" target="_blank" rel="noopener noreferrer">' + escapeHtml(t("tourism_popup_official")) + '</a>',
    '<a href="' + escapeHtml(googleMapsUrl) + '" target="_blank" rel="noopener noreferrer" style="display:block;margin-top:8px;padding:8px 10px;border-radius:6px;background:#28a745;color:#fff;text-align:center;text-decoration:none;font-weight:700">' + escapeHtml(t("tourism_popup_google_maps")) + '</a>',
    '<button type="button" class="tourism-popup-evacuation" style="display:block;width:100%;margin-top:8px;padding:8px 10px;border:0;border-radius:6px;background:#006fd6;color:#fff;text-align:center;font:inherit;font-weight:700;cursor:pointer">' + escapeHtml(t("tourism_popup_find_evacuation")) + '</button>',
  ].join("");
  content.querySelector(".tourism-popup-evacuation")?.addEventListener("click", () => {
    startEvacuationFromTouristSpot(spot);
  });
















  touristSpotInfoWindow?.close();
  touristSpotInfoWindow = new google.maps.InfoWindow({ content, headerContent });
  touristSpotInfoWindow.open({ map, anchor: marker });
}
















function startEvacuationFromTouristSpot(spot) {
  const lat = Number(spot?.location?.lat);
  const lng = Number(spot?.location?.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
  touristSpotInfoWindow?.close();
  setAppMode("evacuation");
  const location = new google.maps.LatLng(lat, lng);
  map.panTo(location);
  setStartPoint(location);
}
















/* ========== マーカー（SVG） ========== */
// size と scaledSize を表示サイズに統一し、透明な領域での誤クリックを防ぐ。
// 当たり判定：point は小さめ、shape で円領域。anchor は足元（下辺中央）。
function addCustomMarker(position, title, type = "building", source = "official", details = null) {
  let iconUrl = "./evacuation_destination.svg";
  if (type === "point") {
    iconUrl = "./HP.svg";
  } else if (details?.is_designated_shelter === true) {
    iconUrl = "./evacuation_destination_shelter.svg";
  }
















  const sizeByType = appMode === "tourism"
    ? { building: 22, point: 14 }
    : { building: 34, point: 20 };
  const w = sizeByType[type] || 30;
  const h = w;
  const cx = Math.floor(w / 2);
  const cy = Math.floor(h / 2);
  const r  = Math.max(6, Math.floor(w / 2) - 2);
















  const marker = new google.maps.Marker({
    position: new google.maps.LatLng(position.lat, position.lng),
    map: map,
    title: title,
    clickable: true,
    icon: {
      url: iconUrl,
      size: new google.maps.Size(w, h), // 透明な領域も表示サイズに合わせる
      scaledSize: new google.maps.Size(w, h),
      origin: new google.maps.Point(0, 0),
      anchor: new google.maps.Point(cx, h - 2)   // 足元
    },
    shape: { type: "circle", coords: [cx, cy, r] },
    opacity: appMode === "tourism" ? 0.35 : 1,
    zIndex: appMode === "tourism" ? 100 : undefined,
    optimized: false
  });
















  marker.addListener("click", () => {
    if (isSelectingBuildingLocation && appMode === "evacuation") {
      selectBuildingLocation(marker.getPosition());
      return;
    }
    // 投稿モードでは、マーカーを押しても地域情報の質問を開く。
    if (appMode === "report") {
      openReportQuestion(marker.getPosition());
      return;
    }
















    const dest = destinations.find(d => Math.abs(d.location.lat - position.lat)<1e-9 && Math.abs(d.location.lng - position.lng)<1e-9) || { name: title, name_en: title, location: position };
    openDestinationPopup(dest, marker);
  });
















  return marker;
}
















// 観光モードでは避難先を補助情報として小さく薄くし、観光地を見やすくする。
function setEvacuationMarkerEmphasisForMode(isTourismMode) {
  const sizeByType = isTourismMode
    ? { building: 22, point: 14 }
    : { building: 34, point: 20 };
















  destinations.forEach((dest) => {
    const marker = dest.marker;
    if (!marker) return;
















    const w = sizeByType[dest.markerType] || (isTourismMode ? 20 : 30);
    const h = w;
    const cx = Math.floor(w / 2);
    const cy = Math.floor(h / 2);
    const r = Math.max(5, Math.floor(w / 2) - 2);
    const currentIcon = marker.getIcon();
















    if (currentIcon && typeof currentIcon === "object") {
      marker.setIcon({
        ...currentIcon,
        size: new google.maps.Size(w, h),
        scaledSize: new google.maps.Size(w, h),
        origin: new google.maps.Point(0, 0),
        anchor: new google.maps.Point(cx, h - 2),
      });
    }
    marker.setShape({ type: "circle", coords: [cx, cy, r] });
    marker.setOpacity(isTourismMode ? 0.35 : 1);
    marker.setZIndex(isTourismMode ? 100 : undefined);
  });
}
















/* ========== ポップアップ（InfoWindow） ========== */
// 矢印先端＝足元（marker.getPosition()）に一致。
// ★変更：アイコン高さを読み取り、pixelOffset を 6〜18px の範囲で自動計算（基準 h*0.35）
function openDestinationPopup(dest, marker) {
  if (isSelfGuidedGpsTraining()) return;
  latestDestination = dest;
















  // ★ここが可変オフセット（lift）の計算
  let lift = 20; // デフォは +10px
  try {
    const icon = marker.getIcon && marker.getIcon();
    const h = (icon && icon.scaledSize && Number(icon.scaledSize.height)) || 0;
    if (h > 0) {
      lift = Math.round(Math.min(30, Math.max(18, h * 0.8)));
    }
  } catch (_) {}
















  const linkId = "goto-" + Math.random().toString(36).slice(2);
  const displayName = getDisplayNameFor(dest);
  const sourceKey = dest.markerType === "building"
    ? (dest.source === "community"
        ? "building_list_shared"
        : dest.source === "user" ? "building_list_local" : "building_list_official")
    : null;
  const displayTitle = sourceKey ? displayName + " — " + t(sourceKey) : displayName;
  const typeLabels = [];
  if (dest.markerType === "building" && dest.source === "official") {
    if (dest.evacuation_category === "tsunami_evacuation_building") {
      typeLabels.push(t("building_type_tsunami_building"));
    } else if (dest.evacuation_category === "designated_emergency_place_tsunami") {
      typeLabels.push(t("building_type_emergency_place"));
    }
    if (dest.is_designated_shelter === true) {
      typeLabels.push(t("building_type_also_shelter"));
    }
    if (dest.classification_status === "review_needed") {
      typeLabels.push(t("building_type_review_needed"));
    }
  }
  const typeHtml = typeLabels.length > 0
    ? `<div style="font-size:12px; color:#444; margin-bottom:6px;">${typeLabels.map(escapeHtml).join(" / ")}</div>`
    : "";
  const html = `
    <div style="font-size:14px; line-height:1.5; background:#fff; color:#000; padding:2px 0;">
      <div style="font-weight:600; margin-bottom:6px;">${escapeHtml(displayTitle)}</div>
      ${typeHtml}
      <a id="${linkId}" href="#" style="color:#007bff; text-decoration:underline;">${t("go_here")}</a>
    </div>
  `;
















  if (!infoWindow) {
    infoWindow = new google.maps.InfoWindow({
      maxWidth: 260,
      pixelOffset: new google.maps.Size(0, -lift)  // ★自動計算した持ち上げ量を適用
    });
  } else {
    infoWindow.setOptions({
      maxWidth: 260,
      pixelOffset: new google.maps.Size(0, -lift)  // ★更新
    });
  }
















  infoWindow.setContent(html);
  infoWindow.setPosition(marker.getPosition()); // 足元に一致
  infoWindow.open(map);
















  google.maps.event.addListenerOnce(infoWindow, "domready", () => {
    const el = document.getElementById(linkId);
    if (!el) return;
    el.addEventListener("click", (e) => {
      e.preventDefault();
      if (!startMarker) {
        displayMessage(t("need_start"));
        map.panTo(marker.getPosition());
        return;
      }
      const origin = startMarker.getPosition();
      drawRoute(origin, dest.location);
    });
  });
}
















/* ========== 出発地点 & 探索 ========== */
function setStartPoint(location, options = {}) {
  if (isSelfGuidedGpsTraining()) return;
  if (!options.fromCurrentLocation) currentLocationRequestId += 1;
  if (startMarker) startMarker.setMap(null);
  startMarker = new google.maps.Marker({
    position: location,
    map: map,
    title: "Start",
  });

  const requestId = ++evacuationSearchRequestId;
  if (!destinationsReady) {
    pendingEvacuationStart = { location, requestId };
    displayMessage(t("destinations_loading"));
    return;
  }

  pendingEvacuationStart = null;
  findClosestPoint(location, requestId);
}




function findClosestPoint(originLatLng, requestId = evacuationSearchRequestId) {
  attemptWithRadius(originLatLng, PRIMARY_RADIUS_M, /*isFallback*/ false, requestId);
}
















function attemptWithRadius(originLatLng, radiusMeters, isFallback, requestId) {
  if (requestId !== evacuationSearchRequestId) return;
  const origin = originLatLng;
  const nearby = collectCandidates(origin, radiusMeters, /*sort*/ true);
















  if (nearby.length === 0) {
    displayMessage(t("none_in_radius", { radius: radiusMeters }));
    directionsRenderer.setDirections({ routes: [] });
    lastDistanceMeters = null;
    lastDurationText = null;
    latestDestination = null;
    return;
  }
















  if (nearby.length > DESTINATION_LIMIT) {
    if (!isFallback) {
      displayMessage(t("rerun_fallback", { radius: FALLBACK_RADIUS_M }));
      attemptWithRadius(origin, FALLBACK_RADIUS_M, /*isFallback*/ true, requestId);
      return;
    } else {
      displayMessage(t("too_many_limit", { limit: DESTINATION_LIMIT }));
    }
  }
















  const candidates = (nearby.length > DESTINATION_LIMIT && isFallback)
    ? nearby.slice(0, DESTINATION_LIMIT)
    : nearby;
















  const destinationLocations = candidates.map(d => d.location);
















  distanceMatrixService.getDistanceMatrix(
    {
      origins: [origin],
      destinations: destinationLocations,
      travelMode: google.maps.TravelMode.WALKING,
    },
    (response, status) => {
      if (requestId !== evacuationSearchRequestId) return;
      if (!isEvacuationRouteMode()) return;
      const statusStr = String(status);
      const isMaxErr =
        statusStr === "MAX_DIMENSIONS_EXCEEDED" ||
        statusStr === "MAX_ELEMENTS_EXCEEDED" ||
        status === google.maps.DistanceMatrixStatus.MAX_ELEMENTS_EXCEEDED ||
        status === google.maps.DistanceMatrixStatus.MAX_DIMENSIONS_EXCEEDED;
















      if (isMaxErr && !isFallback) {
        displayMessage(t("rerun_fallback", { radius: FALLBACK_RADIUS_M }));
        attemptWithRadius(origin, FALLBACK_RADIUS_M, /*isFallback*/ true, requestId);
        return;
      }
















      if (status === google.maps.DistanceMatrixStatus.OK) {
        const distances = response.rows[0].elements;
















        let closestIndex = 0;
        let minDistance = distances[0].distance.value;
        for (let i = 1; i < distances.length; i++) {
          if (distances[i].status === "OK" && distances[i].distance.value < minDistance) {
            minDistance = distances[i].distance.value;
            closestIndex = i;
          }
        }
















        latestDestination = candidates[closestIndex];
        lastDistanceMeters = distances[closestIndex].distance.value;
        lastDurationText  = distances[closestIndex].duration.text;
















        showNearestMessage(latestDestination, lastDistanceMeters, lastDurationText);
        drawRoute(origin, latestDestination.location, requestId);
      } else {
        displayMessage(t("error_status", { status: statusStr }));
      }
    }
  );
}
















function clearGpsTrainingRouteDistance() {
  gpsTrainingRoutePath = [];
  gpsTrainingRouteRemainingMeters = [];
  gpsTrainingRouteDestination = null;
  updateGpsTrainingUI();
}
















function setGpsTrainingRouteDistance(route, destination) {
  const rawPath = [];
  (route?.legs || []).forEach((leg) => {
    (leg.steps || []).forEach((step) => {
      (step.path || []).forEach((latLng) => rawPath.push(latLng));
    });
  });
  if (rawPath.length < 2) {
    (route?.overview_path || []).forEach((latLng) => rawPath.push(latLng));
  }
  const path = rawPath.map((latLng) => ({
    lat: typeof latLng.lat === "function" ? latLng.lat() : Number(latLng.lat),
    lng: typeof latLng.lng === "function" ? latLng.lng() : Number(latLng.lng),
  })).filter((point) => Number.isFinite(point.lat) && Number.isFinite(point.lng));
  gpsTrainingRouteDestination = destination
    ? { lat: Number(destination.lat), lng: Number(destination.lng) }
    : null;
  gpsTrainingRoutePath = path.filter((point, index) =>
    index === 0 || getDistanceInMeters(path[index - 1], point) >= 0.2
  );
  gpsTrainingRouteRemainingMeters = new Array(gpsTrainingRoutePath.length).fill(0);
  for (let index = gpsTrainingRoutePath.length - 2; index >= 0; index -= 1) {
    gpsTrainingRouteRemainingMeters[index] =
      gpsTrainingRouteRemainingMeters[index + 1] +
      getDistanceInMeters(gpsTrainingRoutePath[index], gpsTrainingRoutePath[index + 1]);
  }
  updateGpsTrainingUI();
}
















function calculateGpsTrainingRouteRemaining(point) {
  if (gpsTrainingRoutePath.length < 2) return null;
  const latitudeScale = 111320;
  const longitudeScale = Math.max(1, 111320 * Math.cos(point.lat * Math.PI / 180));
  let nearestDistance = Infinity;
  let remainingDistance = null;
  for (let index = 0; index < gpsTrainingRoutePath.length - 1; index += 1) {
    const start = gpsTrainingRoutePath[index];
    const end = gpsTrainingRoutePath[index + 1];
    const startX = (start.lng - point.lng) * longitudeScale;
    const startY = (start.lat - point.lat) * latitudeScale;
    const endX = (end.lng - point.lng) * longitudeScale;
    const endY = (end.lat - point.lat) * latitudeScale;
    const segmentX = endX - startX;
    const segmentY = endY - startY;
    const segmentLengthSquared = segmentX ** 2 + segmentY ** 2;
    const ratio = segmentLengthSquared > 0
      ? Math.max(0, Math.min(1, -(startX * segmentX + startY * segmentY) / segmentLengthSquared))
      : 0;
    const projected = {
      lat: start.lat + (end.lat - start.lat) * ratio,
      lng: start.lng + (end.lng - start.lng) * ratio,
    };
    const distanceToRoute = getDistanceInMeters(point, projected);
    if (distanceToRoute < nearestDistance) {
      nearestDistance = distanceToRoute;
      remainingDistance =
        getDistanceInMeters(projected, end) + gpsTrainingRouteRemainingMeters[index + 1];
    }
  }
  return nearestDistance <= 100 ? remainingDistance : null;
}
function calculateGpsTrainingDistanceToRoute(point) {
  if (gpsTrainingRoutePath.length < 2) return null;
  const latitudeScale = 111320;
  const longitudeScale = Math.max(1, 111320 * Math.cos(point.lat * Math.PI / 180));
  let nearestDistance = Infinity;
  for (let index = 0; index < gpsTrainingRoutePath.length - 1; index += 1) {
    const start = gpsTrainingRoutePath[index];
    const end = gpsTrainingRoutePath[index + 1];
    const startX = (start.lng - point.lng) * longitudeScale;
    const startY = (start.lat - point.lat) * latitudeScale;
    const endX = (end.lng - point.lng) * longitudeScale;
    const endY = (end.lat - point.lat) * latitudeScale;
    const segmentX = endX - startX;
    const segmentY = endY - startY;
    const segmentLengthSquared = segmentX ** 2 + segmentY ** 2;
    const ratio = segmentLengthSquared > 0
      ? Math.max(0, Math.min(1, -(startX * segmentX + startY * segmentY) / segmentLengthSquared))
      : 0;
    const projected = {
      lat: start.lat + (end.lat - start.lat) * ratio,
      lng: start.lng + (end.lng - start.lng) * ratio,
    };
    nearestDistance = Math.min(nearestDistance, getDistanceInMeters(point, projected));
  }
  return Number.isFinite(nearestDistance) ? nearestDistance : null;
}

function maybeRerouteGpsTraining(point) {
  if (isSelfGuidedGpsTraining() || !isGpsTrainingActive() || gpsTrainingIsDemo || gpsTrainingRerouteInProgress ||
      !latestDestination || gpsTrainingRoutePath.length < 2) return;
  if (Number.isFinite(point.accuracy) && point.accuracy > 50) return;

  const currentLocation = { lat: point.latitude, lng: point.longitude };
  const distanceToRoute = calculateGpsTrainingDistanceToRoute(currentLocation);
  if (!Number.isFinite(distanceToRoute)) return;
  if (distanceToRoute <= GPS_TRAINING_REROUTE_DISTANCE_METERS) {
    gpsTrainingRerouteSampleCount = 0;
    return;
  }

  gpsTrainingRerouteSampleCount += 1;
  const now = Date.now();
  if (gpsTrainingRerouteSampleCount < GPS_TRAINING_REROUTE_REQUIRED_SAMPLES ||
      now - gpsTrainingLastRerouteAt < GPS_TRAINING_REROUTE_COOLDOWN_MS) return;

  gpsTrainingRerouteSampleCount = 0;
  gpsTrainingLastRerouteAt = now;
  gpsTrainingRerouteInProgress = true;
  directionsService.route(
    {
      origin: currentLocation,
      destination: latestDestination.location,
      travelMode: google.maps.TravelMode.WALKING,
    },
    (result, status) => {
      gpsTrainingRerouteInProgress = false;
      if (!isGpsTrainingActive() || status !== google.maps.DirectionsStatus.OK) return;
      // 更新した経路で地図の中心やズームを動かさない。
      directionsRenderer.setOptions({ preserveViewport: true });
      directionsRenderer.setDirections(result);
      setGpsTrainingRouteDistance(result.routes?.[0], latestDestination.location);
      const leg = result.routes?.[0]?.legs?.[0];
      if (leg?.distance?.value != null) lastDistanceMeters = leg.distance.value;
      if (leg?.duration?.text) lastDurationText = leg.duration.text;
    }
  );
}
















function renderGpsTrainingArrivalDialog() {
  const destinationName = document.getElementById("gps-training-arrival-destination-name");
  if (destinationName) {
    destinationName.textContent = latestDestination ? getDisplayNameFor(latestDestination) : "―";
  }
}

function openGpsTrainingArrivalDialog() {
  const dialog = document.getElementById("gps-training-arrival-dialog");
  if (!dialog || dialog.open) return;
  const continueButton = document.getElementById("gps-training-arrival-continue");
  if (continueButton) continueButton.hidden = gpsTrainingIsDemo;
  renderGpsTrainingArrivalDialog();
  dialog.showModal();
}

function dismissGpsTrainingArrivalDialog() {
  const dialog = document.getElementById("gps-training-arrival-dialog");
  if (dialog?.open) dialog.close();
  gpsTrainingArrivalSampleCount = 0;
  gpsTrainingArrivalSnoozeUntil = Date.now() + GPS_TRAINING_ARRIVAL_SNOOZE_MS;
}

function maybeShowGpsTrainingArrival(point) {
  if (isSelfGuidedGpsTraining() || !isGpsTrainingActive() || gpsTrainingIsDemo || !latestDestination ||
      Date.now() < gpsTrainingArrivalSnoozeUntil) return;

  const dialog = document.getElementById("gps-training-arrival-dialog");
  if (dialog?.open) return;
  if (Number.isFinite(point.accuracy) &&
      point.accuracy > GPS_TRAINING_ARRIVAL_MAX_ACCURACY_METERS) {
    gpsTrainingArrivalSampleCount = 0;
    return;
  }

  const distanceToDestination = getDistanceInMeters(
    { lat: point.latitude, lng: point.longitude },
    latestDestination.location
  );
  if (distanceToDestination > GPS_TRAINING_ARRIVAL_DISTANCE_METERS) {
    gpsTrainingArrivalSampleCount = 0;
    return;
  }

  gpsTrainingArrivalSampleCount += 1;
  if (gpsTrainingArrivalSampleCount < GPS_TRAINING_ARRIVAL_REQUIRED_SAMPLES) return;
  gpsTrainingArrivalSampleCount = 0;
  openGpsTrainingArrivalDialog();
}

/* ========== 経路描画 ========== */
function drawRoute(origin, destination, requestId = null) {
  clearGpsTrainingRouteDistance();
  directionsService.route(
    {
      origin: origin,
      destination: destination,
      travelMode: google.maps.TravelMode.WALKING,
    },
    (result, status) => {
      if (requestId !== null && requestId !== evacuationSearchRequestId) return;
      if (!isEvacuationRouteMode()) return;
      if (status === google.maps.DirectionsStatus.OK) {
        directionsRenderer.setDirections(result);
        setGpsTrainingRouteDistance(result.routes?.[0], destination);
        if (latestDestination && lastDistanceMeters != null && lastDurationText != null) {
          showNearestMessage(latestDestination, lastDistanceMeters, lastDurationText);
        } else if (latestDestination) {
          displayMessage(t("drawing_fmt", { name: getDisplayNameFor(latestDestination) }));
        }
      } else {
        displayMessage(t("route_error", { status }));
      }
    }
  );
}
















/* ========== 外部起動 / 現在地 ========== */
function openInGoogleMaps(origin, destination) {
  const url = `https://www.google.com/maps/dir/?api=1&origin=${origin.lat},${origin.lng}&destination=${destination.lat},${destination.lng}&travelmode=walking`;
  window.open(url, "_blank");
}
















function launchGoogleMap() {
  if (!startMarker || !latestDestination) {
    displayMessage(t("need_start"));
    return;
  }
  const origin = startMarker.getPosition();
  openInGoogleMaps(
    { lat: origin.lat(), lng: origin.lng() },
    latestDestination.location
  );
}
















function useCurrentLocation() {
  if (gpsTrainingSurveyPreview || isSelfGuidedGpsTraining()) return;
  const requestId = ++currentLocationRequestId;
  if (navigator.geolocation) {
    navigator.geolocation.getCurrentPosition(
      (position) => {
        if (requestId !== currentLocationRequestId || !isEvacuationRouteMode()) return;
        const latLng = new google.maps.LatLng(
          position.coords.latitude,
          position.coords.longitude
        );
        setStartPoint(latLng, { fromCurrentLocation: true });
      },
      (error) => {
        if (requestId !== currentLocationRequestId || !isEvacuationRouteMode()) return;
        displayMessage("Geolocation error: " + error.message);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  } else {
    displayMessage("This browser does not support Geolocation.");
  }
}
















/* ========== GPS記録 ========== */
function formatGpsTrainingDuration(milliseconds) {
  const totalSeconds = Math.max(0, Math.floor(milliseconds / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const mm = String(minutes).padStart(2, "0");
  const ss = String(seconds).padStart(2, "0");
  return hours > 0 ? `${String(hours).padStart(2, "0")}:${mm}:${ss}` : `${mm}:${ss}`;
}
















function formatGpsTrainingDistance(meters) {
  if (meters < 1000) return `${Math.round(meters)} m`;
  return `${(meters / 1000).toFixed(2)} km`;
}
















// 自力避難は、地図表示と経路検索の両方を止める（GPS記録は共通）。
function isSelfGuidedGpsTraining() {
  return appMode === "training" && gpsTrainingMethod === "without_app";
}

function clearGpsTrainingTrialMap() {
  // 前の試行・現在地検索の遅い応答が、この試行へ混入しないよう無効にする。
  currentLocationRequestId += 1;
  evacuationSearchRequestId += 1;
  pendingEvacuationStart = null;
  startMarker?.setMap(null);
  startMarker = null;
  directionsRenderer?.setDirections({ routes: [] });
  latestDestination = null;
  lastDistanceMeters = null;
  lastDurationText = null;
  infoWindow?.close();
  clearGpsTrainingMap();
  clearGpsTrainingRouteDistance();
}

function showTrainingSurveySent() {
  const dialog = document.getElementById("training-survey-sent-dialog");
  if (!dialog.open) dialog.showModal();
}

function finishGpsTrainingExperience() {
  gpsTrainingContinuationConsent = null;
  if (gpsTrainingIsDemo) gpsTrainingPoints = [];
  if (!gpsTrainingSurveyPreview) clearGpsTrainingTrialMap();
  setAppMode("evacuation");
  displayMessage(t("info_hint"));
}

function chooseGpsTrainingMethod(method) {
  if (!["with_app", "without_app"].includes(method) || isGpsTrainingActive()) return false;
  if (gpsTrainingPoints.length > 0 && gpsTrainingDatabaseState !== "saved") {
    setGpsTrainingStatus("training_method_save_first");
    return false;
  }
  gpsTrainingMethod = method;
  gpsTrainingContinuationConsent = null;
  if (gpsTrainingSurveyPreview) setAppMode("evacuation");
  else clearGpsTrainingTrialMap();
  gpsTrainingPoints = [];
  gpsTrainingDistanceMeters = 0;
  gpsTrainingStartedAt = null;
  gpsTrainingStoppedAt = null;
  gpsTrainingSessionId = "";
  gpsTrainingDatabaseState = "idle";
  gpsTrainingIsDemo = false;
  gpsTrainingSessionMethod = null;
  setGpsTrainingStatus(method === "without_app" ? "training_method_self_idle" : "gps_training_idle");
  return true;
}

function openGpsTrainingMethodDialog(onSelected) {
  if (isGpsTrainingActive()) return;
  if (!window.trainingSurvey) {
    window.alert(t("training_survey_load_failed"));
    return;
  }
  if (gpsTrainingPoints.length > 0 && gpsTrainingDatabaseState !== "saved") {
    setGpsTrainingStatus("training_method_save_first");
    return;
  }
  if (!window.trainingSurvey.hasProfile()) {
    window.trainingSurvey.openProfile(() => openGpsTrainingMethodDialog(onSelected));
    return;
  }
  const dialog = document.getElementById("training-method-dialog");
  if (!dialog) return;
  gpsTrainingMethodCallback = onSelected;
  document.getElementById("training-method-survey-only").hidden = IS_TRAINING_DEMO_VIEW;
  dialog.querySelectorAll("[data-i18n]").forEach((element) => {
    element.textContent = t(element.dataset.i18n);
  });
  if (!dialog.open) dialog.showModal();
}

// 自力避難の終了後は、本人の選択で保存してから次へ進む。
function openGpsTrainingSelfFinish() {
  if (!isSelfGuidedGpsTraining() || isGpsTrainingActive() || !gpsTrainingStoppedAt) return;
  if (gpsTrainingPoints.length && window.trainingSurvey && !window.trainingSurvey.isTrialAnswered()) {
    window.trainingSurvey.openPost();
    return;
  }
  const dialog = document.getElementById("training-self-finish-dialog");
  if (!dialog) return;
  dialog.querySelectorAll("[data-i18n]").forEach((element) => {
    element.textContent = t(element.dataset.i18n);
  });
  const status = document.getElementById("training-self-finish-status");
  if (status) {
    status.hidden = gpsTrainingPoints.length > 0;
    status.textContent = gpsTrainingPoints.length > 0 ? "" : t("training_self_finish_no_points");
    status.dataset.error = String(gpsTrainingPoints.length === 0);
  }
  if (!dialog.open) dialog.showModal();
}

async function finishSelfGuidedTraining(nextMethod) {
  const dialog = document.getElementById("training-self-finish-dialog");
  if (!dialog?.open || !isSelfGuidedGpsTraining() || isGpsTrainingActive() ||
      dialog.getAttribute("aria-busy") === "true") return;
  const controls = dialog.querySelectorAll("button");
  const status = document.getElementById("training-self-finish-status");
  dialog.setAttribute("aria-busy", "true");
  controls.forEach((control) => { control.disabled = true; });
  if (status) {
    status.hidden = false;
    status.dataset.error = "false";
    status.textContent = t("training_self_finish_saving");
  }
  const saved = gpsTrainingPoints.length === 0 || gpsTrainingDatabaseState === "saved" ||
    await uploadGpsTrainingToDatabase();
  dialog.removeAttribute("aria-busy");
  controls.forEach((control) => { control.disabled = false; });
  if (!saved) {
    if (status) {
      status.dataset.error = "true";
      status.textContent = t(gpsTrainingStatusKey === "training_method_setup_required"
        ? "training_method_setup_required" : "training_self_finish_error");
    }
    return;
  }
  dialog.close();
  if (nextMethod === "with_app") {
    if (!chooseGpsTrainingMethod("with_app")) return;
    gpsTrainingContinuationConsent = gpsTrainingSessionConsent;
    setAppMode("training");
    if (IS_TRAINING_DEMO_VIEW) prepareGpsTrainingDemoScenario();
    else useCurrentLocation();
  } else if (gpsTrainingPoints.length > 0 && window.trainingSurvey?.hasAnswers()) {
    showTrainingSurveySent();
  } else {
    finishGpsTrainingExperience();
  }
}

function updateGpsTrainingMethodUI() {
  const selfGuided = isSelfGuidedGpsTraining();
  const wasSelfGuided = document.body.classList.contains("gps-training-self");
  document.body.classList.toggle("gps-training-self", selfGuided);
  if (wasSelfGuided && !selfGuided && map) {
    // display:none から復帰した地図にも、現在の表示サイズを反映する。
    window.requestAnimationFrame(() => {
      if (isSelfGuidedGpsTraining()) return;
      const center = map.getCenter();
      google.maps.event.trigger(map, "resize");
      if (center) map.setCenter(center);
    });
  }
  const view = document.getElementById("gps-training-self-view");
  if (view) view.hidden = !selfGuided;
  const help = document.getElementById("gps-training-self-status");
  if (help) help.textContent = t(isGpsTrainingActive() ? "training_method_self_active"
    : gpsTrainingDatabaseState === "saved" ? "training_method_self_saved"
    : gpsTrainingStoppedAt ? "training_method_self_finished" : "training_method_self_ready");
  const description = document.querySelector(".gps-training-description");
  if (description) description.textContent = t(selfGuided ? "training_method_self_idle" : "gps_training_description");
}

function isGpsTrainingActive() {
  return gpsTrainingWatchId !== null || gpsTrainingDemoTimerId !== null;
}
















function updateGpsTrainingUI() {
  updateGpsTrainingMethodUI();
  const summaryElement = document.getElementById("gps-training-summary");
  const idElement = document.getElementById("gps-training-id");
  const startedAtElement = document.getElementById("gps-training-started-at");
  const endedAtElement = document.getElementById("gps-training-ended-at");
  const elapsedElement = document.getElementById("gps-training-elapsed");
  const distanceElement = document.getElementById("gps-training-distance");
  const pointsElement = document.getElementById("gps-training-points");
  const routeRemainingElement = document.getElementById("gps-training-route-remaining");
  const statusElement = document.getElementById("gps-training-status");
  const stepElement = document.getElementById("gps-training-step");
  const stepBadgeElement = document.getElementById("gps-training-step-badge");
  const stepMessageElement = document.getElementById("gps-training-step-message");
  const startButton = document.getElementById("gps-training-start");
  const stopButton = document.getElementById("gps-training-stop");
  const demoButton = document.getElementById("gps-training-demo");
















  const uploadButton = document.getElementById("gps-training-upload");
  if (!summaryElement || !idElement || !startedAtElement || !endedAtElement ||
      !elapsedElement || !distanceElement || !pointsElement || !routeRemainingElement || !statusElement || !stepElement ||
      !stepBadgeElement || !stepMessageElement || !startButton || !stopButton || !demoButton || !uploadButton) return;
















  const endTime = gpsTrainingStoppedAt || Date.now();
  const elapsed = gpsTrainingStartedAt ? endTime - gpsTrainingStartedAt : 0;
  const locale = LANG === "ja" ? "ja-JP" : "en-US";
  idElement.textContent = gpsTrainingSessionId || "―";
  startedAtElement.textContent = gpsTrainingStartedAt
    ? new Date(gpsTrainingStartedAt).toLocaleString(locale)
    : "―";
  endedAtElement.textContent = gpsTrainingStoppedAt
    ? new Date(gpsTrainingStoppedAt).toLocaleString(locale)
    : "―";
  elapsedElement.textContent = formatGpsTrainingDuration(elapsed);
  distanceElement.textContent = formatGpsTrainingDistance(gpsTrainingDistanceMeters);
  pointsElement.textContent = fmtNum(gpsTrainingPoints.length);
  const latestPoint = gpsTrainingPoints[gpsTrainingPoints.length - 1];
  const routeMatchesDestination = latestDestination?.location && gpsTrainingRouteDestination &&
    getDistanceInMeters(latestDestination.location, gpsTrainingRouteDestination) <= 1;
  const routeRemainingDistance = latestPoint && routeMatchesDestination
    ? calculateGpsTrainingRouteRemaining({ lat: latestPoint.latitude, lng: latestPoint.longitude })
    : null;
  routeRemainingElement.textContent = Number.isFinite(routeRemainingDistance)
    ? formatGpsTrainingDistance(routeRemainingDistance)
    : "―";
  statusElement.textContent = t(gpsTrainingStatusKey, gpsTrainingStatusVars);
















  const isRecording = isGpsTrainingActive();
  const isTrainingMode = appMode === "training";
  const isFinished = isTrainingMode && !isRecording && !gpsTrainingIsDemo && gpsTrainingStoppedAt !== null && gpsTrainingPoints.length > 0;
  document.body.classList.toggle("gps-training-active", isTrainingMode && isRecording);
  document.body.classList.toggle("gps-training-finished", isFinished);
  const selfGuided = isSelfGuidedGpsTraining();
  const hasRoute = isTrainingMode && latestDestination && gpsTrainingRoutePath.length >= 2;
  const canPrepareTraining = !gpsTrainingSurveyPreview && (selfGuided || hasRoute);
  summaryElement.textContent = isRecording
    ? t("gps_training_active_title")
    : gpsTrainingDatabaseState === "saved"
      ? t("gps_training_saved_title")
      : isFinished
        ? t("gps_training_result_title")
        : t("gps_training_title");
















  const isDemoFinished = isTrainingMode && !isRecording && gpsTrainingIsDemo && gpsTrainingStoppedAt !== null;
  let stepKey = "gps_training_step_route";
  let stepLabelKey = "gps_training_step_label_route";
  let stepState = "route";
  if (gpsTrainingDatabaseState === "saved") {
    stepKey = "gps_training_step_saved";
    stepLabelKey = "gps_training_step_label_saved";
    stepState = "complete";
  } else if (isDemoFinished) {
    stepKey = "gps_training_step_demo_complete";
    stepLabelKey = "gps_training_step_label_demo_complete";
    stepState = "demo";
  } else if (isFinished) {
    stepKey = "gps_training_step_save";
    stepLabelKey = "gps_training_step_label_save";
    stepState = "save";
  } else if (isRecording) {
    stepKey = selfGuided ? "training_method_self_step" : "gps_training_step_move";
    stepLabelKey = "gps_training_step_label_move";
    stepState = "active";
  } else if (canPrepareTraining) {
    stepKey = "gps_training_step_start";
    stepLabelKey = "gps_training_step_label_start";
    stepState = "ready";
  }
  stepBadgeElement.textContent = t(stepLabelKey);
  stepMessageElement.textContent = t(stepKey);
  stepElement.dataset.state = stepState;
  startButton.disabled = isRecording || !canPrepareTraining || isFinished;
  startButton.hidden = IS_TRAINING_DEMO_VIEW && !selfGuided;
  stopButton.disabled = !isRecording;
  demoButton.hidden = !IS_TRAINING_DEMO_VIEW || selfGuided;
  demoButton.disabled = isRecording || !hasRoute;
















  uploadButton.disabled = gpsTrainingPoints.length === 0 || isRecording || gpsTrainingIsDemo ||
    gpsTrainingDatabaseState === "saving" || gpsTrainingDatabaseState === "saved";
  const canStartTraining = isTrainingMode && canPrepareTraining && !isRecording && !isFinished && !isDemoFinished &&
    gpsTrainingDatabaseState !== "saved";
  document.body.classList.toggle("gps-training-ready", canStartTraining);
  startButton.classList.toggle("is-next-action", canStartTraining && (!IS_TRAINING_DEMO_VIEW || selfGuided));
  demoButton.classList.toggle("is-next-action", canStartTraining && IS_TRAINING_DEMO_VIEW);
  stopButton.classList.toggle("is-next-action", isTrainingMode && isRecording);
  uploadButton.classList.toggle("is-next-action", isFinished && !uploadButton.disabled);
}
















function setGpsTrainingStatus(key, vars = {}) {
  gpsTrainingStatusKey = key;
  gpsTrainingStatusVars = vars;
  updateGpsTrainingUI();
}
















function clearGpsTrainingMap() {
  resetGpsTrainingCameraFollow();
  gpsTrainingPolyline?.setMap(null);
  gpsTrainingMarker?.setMap(null);
  gpsTrainingAccuracyCircle?.setMap(null);
  gpsTrainingPolyline = null;
  gpsTrainingMarker = null;
  gpsTrainingAccuracyCircle = null;
  gpsTrainingDisplayHeading = null;
  gpsTrainingHeadingSamples = [];
  gpsTrainingDeviceHeading = null;
  gpsTrainingLastMovementHeadingAt = 0;
  resetGpsTrainingMapHeading();
}
















async function requestGpsTrainingWakeLock() {
  if (!("wakeLock" in navigator) || !isGpsTrainingActive() || gpsTrainingWakeLock) return;
  try {
    const wakeLock = await navigator.wakeLock.request("screen");
    if (!isGpsTrainingActive()) {
      await wakeLock.release();
      return;
    }
    gpsTrainingWakeLock = wakeLock;
    wakeLock.addEventListener("release", () => {
      if (gpsTrainingWakeLock === wakeLock) gpsTrainingWakeLock = null;
    }, { once: true });
  } catch (error) {
    // 非対応端末や省電力設定で拒否された場合も、GPS記録自体は継続する。
    gpsTrainingWakeLock = null;
  }
}
















async function releaseGpsTrainingWakeLock() {
  const wakeLock = gpsTrainingWakeLock;
  gpsTrainingWakeLock = null;
  if (!wakeLock) return;
  try {
    await wakeLock.release();
  } catch (error) {
    // すでにブラウザ側で解除済みの場合は何もしない。
  }
}
















function handleGpsTrainingVisibilityChange() {
  // 画面へ戻ったとき、計測中なら自動消灯防止を再取得する。
  if (document.visibilityState === "visible" && isGpsTrainingActive()) {
    requestGpsTrainingWakeLock();
  }
}
















function calculateGpsTrainingBearing(from, to) {
  const toRad = (degrees) => degrees * Math.PI / 180;
  const lat1 = toRad(from.latitude);
  const lat2 = toRad(to.latitude);
  const deltaLng = toRad(to.longitude - from.longitude);
  const y = Math.sin(deltaLng) * Math.cos(lat2);
  const x = Math.cos(lat1) * Math.sin(lat2) -
    Math.sin(lat1) * Math.cos(lat2) * Math.cos(deltaLng);
  return (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
}
















function smoothGpsTrainingHeading(nextHeading) {
  if (!Number.isFinite(nextHeading)) return gpsTrainingDisplayHeading;
  gpsTrainingHeadingSamples.push((nextHeading + 360) % 360);
  if (gpsTrainingHeadingSamples.length > 4) gpsTrainingHeadingSamples.shift();
















  const sumSin = gpsTrainingHeadingSamples.reduce(
    (sum, heading) => sum + Math.sin(heading * Math.PI / 180),
    0
  );
  const sumCos = gpsTrainingHeadingSamples.reduce(
    (sum, heading) => sum + Math.cos(heading * Math.PI / 180),
    0
  );
  gpsTrainingDisplayHeading = (Math.atan2(sumSin, sumCos) * 180 / Math.PI + 360) % 360;
  return gpsTrainingDisplayHeading;
}
















function getGpsTrainingMapHeading() {
  const heading = Number(map?.getHeading?.());
  return Number.isFinite(heading) ? (heading + 360) % 360 : 0;
}


function rotateGpsTrainingMapToHeading(heading) {
  if (gpsTrainingCameraPaused || !map || !Number.isFinite(heading) || typeof map.setHeading !== "function") {
    return getGpsTrainingMapHeading();
  }

  const renderingType = typeof map.getRenderingType === "function"
    ? map.getRenderingType()
    : null;
  const vectorType = google.maps.RenderingType?.VECTOR;
  if (renderingType && vectorType && renderingType !== vectorType) {
    return getGpsTrainingMapHeading();
  }

  const currentHeading = getGpsTrainingMapHeading();
  const difference = ((heading - currentHeading + 540) % 360) - 180;
  // 小さな方位変化は無視し、大きな変化も一度に回しすぎないよう滑らかに追従させる。
  if (Math.abs(difference) >= 6) {
    const nextHeading = (currentHeading + difference * 0.65 + 360) % 360;
    if (typeof map.setTilt === "function") map.setTilt(0);
    map.setHeading(nextHeading);
  }
  return getGpsTrainingMapHeading();
}


function resetGpsTrainingMapHeading() {
  if (!map) return;
  if (typeof map.setTilt === "function") map.setTilt(0);
  if (typeof map.setHeading === "function") map.setHeading(0);
}


function getGpsTrainingMarkerScreenHeading(heading, mapHeading) {
  if (!Number.isFinite(heading)) return null;
  return (heading - mapHeading + 360) % 360;
}


function createGpsTrainingNavigationIcon(heading) {
  const hasHeading = Number.isFinite(heading);
  const rotation = hasHeading ? (heading + 360) % 360 : 0;
  const markerContent = hasHeading
    ? '<g transform="rotate(' + rotation + ' 32 32)">' +
      '<path d="M32 10 L44 46 L32 40 L20 46 Z" fill="#ffffff" stroke="#ffffff" stroke-width="2" stroke-linejoin="round"/>' +
      '</g>'
    : '<circle cx="32" cy="32" r="8" fill="#ffffff"/>';

  // Google Mapsのナビ表示に近い、円形の現在地マーカー内へ進行方向を示す。
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64">' +
    '<circle cx="32" cy="32" r="29" fill="#ffffff" fill-opacity="0.98" stroke="#d4e1eb" stroke-width="2"/>' +
    '<circle cx="32" cy="32" r="24" fill="#1976d2"/>' +
    markerContent +
    '</svg>';

  return {
    url: "data:image/svg+xml;charset=UTF-8," + encodeURIComponent(svg),
    scaledSize: new google.maps.Size(58, 58),
    anchor: new google.maps.Point(29, 29),
  };
}


function getGpsTrainingScreenAngle() {
  const screenAngle = window.screen?.orientation?.angle;
  if (Number.isFinite(screenAngle)) return screenAngle;
  return Number.isFinite(window.orientation) ? Number(window.orientation) : 0;
}








function handleGpsTrainingOrientation(event) {
  let heading = null;
  if (Number.isFinite(event.webkitCompassHeading)) {
    // iPhone / iPadでは、端末上部が向いている方角を直接取得する。
    heading = Number(event.webkitCompassHeading);
  } else if (event.absolute === true && Number.isFinite(event.alpha)) {
    // Android等の絶対方位は、北を0度とする時計回りの角度へ変換する。
    heading = (360 - Number(event.alpha) + getGpsTrainingScreenAngle() + 360) % 360;
  }
  if (!Number.isFinite(heading)) return;








  gpsTrainingDeviceHeading = heading;
  const movementHeadingIsFresh = Date.now() - gpsTrainingLastMovementHeadingAt < 2500;
  if (!isGpsTrainingActive() || !gpsTrainingMarker || movementHeadingIsFresh) return;








  const displayHeading = smoothGpsTrainingHeading(heading);
  const mapHeading = rotateGpsTrainingMapToHeading(displayHeading);
  const markerHeading = getGpsTrainingMarkerScreenHeading(displayHeading, mapHeading);
  gpsTrainingMarker.setIcon(createGpsTrainingNavigationIcon(markerHeading));
}








async function requestGpsTrainingOrientation() {
  if (gpsTrainingOrientationListening || typeof window.DeviceOrientationEvent === "undefined") return;
  try {
    if (typeof window.DeviceOrientationEvent.requestPermission === "function") {
      const permission = await window.DeviceOrientationEvent.requestPermission(true);
      if (permission !== "granted") return;
    }
    window.addEventListener("deviceorientationabsolute", handleGpsTrainingOrientation, true);
    window.addEventListener("deviceorientation", handleGpsTrainingOrientation, true);
    gpsTrainingOrientationListening = true;
  } catch (error) {
    // 方位センサーを利用できない端末でも、GPSによる方向表示と訓練は続行する。
    gpsTrainingOrientationListening = false;
  }
}








function stopGpsTrainingOrientation() {
  if (gpsTrainingOrientationListening) {
    window.removeEventListener("deviceorientationabsolute", handleGpsTrainingOrientation, true);
    window.removeEventListener("deviceorientation", handleGpsTrainingOrientation, true);
  }
  gpsTrainingOrientationListening = false;
  gpsTrainingDeviceHeading = null;
  gpsTrainingLastMovementHeadingAt = 0;
}








function handleGpsTrainingPosition(position) {
  const coords = position.coords;
  const point = {
    timestamp: Number(position.timestamp) || Date.now(),
    latitude: Number(coords.latitude),
    longitude: Number(coords.longitude),
    accuracy: Number.isFinite(coords.accuracy) ? Number(coords.accuracy) : null,
    altitude: Number.isFinite(coords.altitude) ? Number(coords.altitude) : null,
    heading: Number.isFinite(coords.heading) ? Number(coords.heading) : null,
    speed: Number.isFinite(coords.speed) ? Number(coords.speed) : null,
  };
  if (!Number.isFinite(point.latitude) || !Number.isFinite(point.longitude)) return;
















  const previous = gpsTrainingPoints[gpsTrainingPoints.length - 1];
  if (previous && previous.timestamp === point.timestamp) return;
  let segmentDistance = null;
  if (previous) {
    segmentDistance = getDistanceInMeters(
      { lat: previous.latitude, lng: previous.longitude },
      { lat: point.latitude, lng: point.longitude }
    );
    const seconds = Math.max(1, (point.timestamp - previous.timestamp) / 1000);
    // 瞬間的な大きな位置飛びは距離計算から除外する。元の測位点は記録に残す。
    if (segmentDistance <= Math.max(100, seconds * 15)) {
      gpsTrainingDistanceMeters += segmentDistance;
    }
  }
















  // GPSが移動方向を返した場合は優先し、未取得時は直前の測位点から方角を計算する。
  const gpsHeading = Number.isFinite(point.heading) &&
    (point.speed === null || point.speed >= 0.5)
      ? point.heading
      : null;
  const calculatedHeading = previous && Number.isFinite(segmentDistance) &&
    segmentDistance >= 3 && segmentDistance <= 60
      ? calculateGpsTrainingBearing(previous, point)
      : null;
  const movementHeading = Number.isFinite(gpsHeading) ? gpsHeading : calculatedHeading;
  if (Number.isFinite(movementHeading)) gpsTrainingLastMovementHeadingAt = Date.now();
  const displayHeading = smoothGpsTrainingHeading(
    Number.isFinite(movementHeading) ? movementHeading : gpsTrainingDeviceHeading
  );
















  gpsTrainingPoints.push(point);
  if (isSelfGuidedGpsTraining()) {
    setGpsTrainingStatus("gps_training_recording", { accuracy: Math.round(point.accuracy || 0) });
    return;
  }
  maybeRerouteGpsTraining(point);
  maybeShowGpsTrainingArrival(point);
















  const latLng = new google.maps.LatLng(point.latitude, point.longitude);
  if (!gpsTrainingPolyline) {
    gpsTrainingPolyline = new google.maps.Polyline({
      map,
      path: [],
      geodesic: true,
      strokeColor: "#e53935",
      strokeOpacity: 0.95,
      strokeWeight: 5,
      zIndex: 950,
    });
  }
  gpsTrainingPolyline.getPath().push(latLng);
















  const markerTitle = t("gps_training_recording", {
    accuracy: Math.round(point.accuracy || 0),
  });
  const mapHeading = rotateGpsTrainingMapToHeading(displayHeading);
  const markerHeading = getGpsTrainingMarkerScreenHeading(displayHeading, mapHeading);
  const navigationIcon = createGpsTrainingNavigationIcon(markerHeading);
  if (!gpsTrainingMarker) {
    gpsTrainingMarker = new google.maps.Marker({
      map,
      position: latLng,
      title: markerTitle,
      zIndex: 1100,
      icon: navigationIcon,
    });
  } else {
    gpsTrainingMarker.setPosition(latLng);
    gpsTrainingMarker.setTitle(markerTitle);
    gpsTrainingMarker.setIcon(navigationIcon);
  }
















  const accuracyRadius = Math.min(100, Math.max(5, point.accuracy || 8));
  if (!gpsTrainingAccuracyCircle) {
    gpsTrainingAccuracyCircle = new google.maps.Circle({
      map,
      center: latLng,
      radius: accuracyRadius,
      clickable: false,
      strokeColor: "#4285f4",
      strokeOpacity: 0.28,
      strokeWeight: 1,
      fillColor: "#4285f4",
      fillOpacity: 0.12,
      zIndex: 900,
    });
  } else {
    gpsTrainingAccuracyCircle.setCenter(latLng);
    gpsTrainingAccuracyCircle.setRadius(accuracyRadius);
  }
















  if (!gpsTrainingCameraPaused) {
    map.panTo(latLng);
    if (gpsTrainingPoints.length === 1) map.setZoom(Math.max(map.getZoom() || 15, 18));
  }
  if (gpsTrainingIsDemo) {
    setGpsTrainingStatus("gps_training_demo_recording");
  } else {
    setGpsTrainingStatus("gps_training_recording", {
      accuracy: Math.round(point.accuracy || 0),
    });
  }
}
















function handleGpsTrainingError(error) {
  const key = error?.code === 1
    ? "gps_training_permission_denied"
    : error?.code === 2
      ? "gps_training_unavailable"
      : error?.code === 3
        ? "gps_training_timeout"
        : "gps_training_error";
  setGpsTrainingStatus(key);
















  // 権限拒否の場合は、そのまま待ち続けず記録操作を終了する。
  if (error?.code === 1 && gpsTrainingWatchId !== null) {
    navigator.geolocation.clearWatch(gpsTrainingWatchId);
    gpsTrainingWatchId = null;
    releaseGpsTrainingWakeLock();
    if (gpsTrainingTimerId !== null) clearInterval(gpsTrainingTimerId);
    gpsTrainingTimerId = null;
    resetGpsTrainingCameraFollow();
    gpsTrainingStoppedAt = Date.now();
    updateGpsTrainingUI();
  }
}
















function createGpsTrainingSessionId(timestamp) {
  const date = new Date(timestamp);
  const pad = (value) => String(value).padStart(2, "0");
  const localStamp = [
    date.getFullYear(),
    pad(date.getMonth() + 1),
    pad(date.getDate()),
    pad(date.getHours()),
    pad(date.getMinutes()),
    pad(date.getSeconds()),
  ].join("");
  return `training-${localStamp}-${Math.random().toString(36).slice(2, 8)}`;
}
















// 研究用のGPS記録・訓練への入口を同意画面で保護する。
function ensureGpsTrainingResearchConsent(onAccepted, forNewTraining = false) {
  const consent = window.trainingResearchConsent;
  const acceptedRecord = consent?.getRecord();
  const isContinuation = gpsTrainingMethod === "with_app" && acceptedRecord === gpsTrainingContinuationConsent;
  if (acceptedRecord && (!forNewTraining || acceptedRecord !== gpsTrainingSessionConsent || isContinuation)) return true;
  consent?.request(onAccepted, { reset: forNewTraining });
  return false;
}

function startGpsTraining() {
  if (gpsTrainingSurveyPreview) return;
  if (!gpsTrainingMethod) {
    openGpsTrainingMethodDialog(() => setAppMode("training"));
    return;
  }
  if (!isSelfGuidedGpsTraining() && (!latestDestination || gpsTrainingRoutePath.length < 2)) {
    setGpsTrainingStatus("gps_training_select_route");
    return;
  }
  if (!navigator.geolocation) {
    setGpsTrainingStatus("gps_training_unsupported");
    return;
  }
  if (isGpsTrainingActive()) return;
  if (gpsTrainingPoints.length > 0 && gpsTrainingDatabaseState !== "saved") {
    setGpsTrainingStatus("training_method_save_first");
    return;
  }
  if (!window.trainingSurvey) {
    setGpsTrainingStatus("training_survey_load_failed");
    return;
  }
  if (!ensureGpsTrainingResearchConsent(startGpsTraining, true)) return;
  if (!window.trainingSurvey.hasProfile()) {
    window.trainingSurvey.openProfile(startGpsTraining);
    return;
  }
















  setAppMode("training");
  clearGpsTrainingMap();
  // クリック操作の中で方位センサーの許可を求める。拒否されてもGPS訓練は続行する。
  if (!isSelfGuidedGpsTraining()) requestGpsTrainingOrientation();
  gpsTrainingPoints = [];
  gpsTrainingDistanceMeters = 0;
  gpsTrainingStartedAt = Date.now();
  gpsTrainingStoppedAt = null;
  gpsTrainingSessionId = createGpsTrainingSessionId(gpsTrainingStartedAt);
  gpsTrainingSessionMethod = gpsTrainingMethod;
  gpsTrainingSessionConsent = window.trainingResearchConsent.getRecord();
  gpsTrainingContinuationConsent = null;
  gpsTrainingDatabaseState = "idle";
  gpsTrainingRerouteSampleCount = 0;
  gpsTrainingLastRerouteAt = 0;
  gpsTrainingRerouteInProgress = false;
  gpsTrainingArrivalSampleCount = 0;
  gpsTrainingArrivalSnoozeUntil = 0;
  gpsTrainingIsDemo = false;
  window.trainingSurvey.beginTrial({
    id: gpsTrainingSessionId, method: gpsTrainingSessionMethod, isDemo: gpsTrainingIsDemo,
    consent: gpsTrainingSessionConsent,
    destination: latestDestination ? {
      name: getDisplayNameFor(latestDestination),
      latitude: latestDestination.location.lat, longitude: latestDestination.location.lng
    } : null,
    origin: startMarker ? {
      latitude: startMarker.getPosition().lat(), longitude: startMarker.getPosition().lng()
    } : null
  });
  document.getElementById("gps-training-panel").open = true;
  setGpsTrainingStatus("gps_training_starting");
















  const recordingId = gpsTrainingSessionId;
  gpsTrainingWatchId = navigator.geolocation.watchPosition(
    (position) => { if (recordingId === gpsTrainingSessionId && isGpsTrainingActive()) handleGpsTrainingPosition(position); },
    (error) => { if (recordingId === gpsTrainingSessionId && isGpsTrainingActive()) handleGpsTrainingError(error); },
    { enableHighAccuracy: true, timeout: 15000, maximumAge: 1000 }
  );
  requestGpsTrainingWakeLock();
  gpsTrainingTimerId = window.setInterval(updateGpsTrainingUI, 1000);
  updateGpsTrainingUI();
}
















function prepareGpsTrainingDemoScenario() {
  if (!IS_TRAINING_DEMO_VIEW || isGpsTrainingActive()) return;
  if (!ensureGpsTrainingResearchConsent(prepareGpsTrainingDemoScenario)) return;
  if (!map) {
    displayMessage(LANG === "ja" ? "地図を読み込み中です。少し待ってからもう一度押してください。" : "The map is still loading. Please try again shortly.");
    return;
  }
  setAppMode("training");
  showGpsTrainingExampleRoute();
  setGpsTrainingStatus("gps_training_demo_location");
}

function openGpsTrainingSurveyPreview(backTarget = "welcome-dialog") {
  const dialog = document.getElementById("training-survey-location-dialog");
  if (!dialog || !map || !window.trainingResearchConsent.isAccepted()) return false;
  dialog.dataset.backTarget = backTarget;
  document.getElementById("training-survey-location-search").disabled = false;
  document.getElementById("training-survey-location-status").textContent = "";
  if (!dialog.open) dialog.showModal();
  return true;
}

function showGpsTrainingSurveyPreview(location = null) {
  if (!map || !window.trainingResearchConsent.isAccepted() || !chooseGpsTrainingMethod("with_app")) return;
  document.getElementById("training-survey-location-dialog")?.close();
  gpsTrainingMethodCallback = null;
  gpsTrainingSurveyPreview = location ? "nearby" : "example";
  setAppMode("training");
  if (!location) {
    showGpsTrainingExampleRoute();
    return;
  }
  map.setZoom(17);
  map.panTo(location);
  setStartPoint(location, { fromCurrentLocation: true });
}

function setupGpsTrainingSurveyPreview() {
  const dialog = document.getElementById("training-survey-location-dialog");
  const search = document.getElementById("training-survey-location-search");
  const status = document.getElementById("training-survey-location-status");
  const back = () => {
    // 選択画面へ戻ったあとに位置情報が届いても、地図を開かない。
    currentLocationRequestId += 1;
    dialog.close();
    const previous = document.getElementById(dialog.dataset.backTarget);
    if (previous && !previous.open) previous.showModal();
  };
  document.getElementById("training-survey-location-back").addEventListener("click", back);
  dialog.addEventListener("cancel", event => { event.preventDefault(); back(); });
  document.getElementById("training-survey-location-example").addEventListener("click", () => showGpsTrainingSurveyPreview());
  document.getElementById("training-survey-preview-example").addEventListener("click", () => {
    if (gpsTrainingSurveyPreview === "nearby") showGpsTrainingSurveyPreview();
  });
  document.getElementById("training-survey-preview-action").addEventListener("click", () => {
    if (gpsTrainingSurveyPreview) window.trainingSurvey.openSurveyOnly();
  });
  search.addEventListener("click", () => {
    if (!dialog.open || search.disabled) return;
    const requestId = ++currentLocationRequestId;
    const isCurrent = () => dialog.open && requestId === currentLocationRequestId;
    const showError = () => {
      if (!isCurrent()) return;
      search.disabled = false;
      status.textContent = t("training_survey_location_error");
    };
    if (!navigator.geolocation) {
      showError();
      return;
    }
    search.disabled = true;
    status.textContent = t("training_survey_location_wait");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (!isCurrent()) return;
        search.disabled = false;
        showGpsTrainingSurveyPreview(new google.maps.LatLng(coords.latitude, coords.longitude));
      },
      showError,
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  });
}

function showGpsTrainingExampleRoute() {
  const demoLocation = new google.maps.LatLng(
    TRAINING_DEMO_START_LOCATION.lat,
    TRAINING_DEMO_START_LOCATION.lng
  );
  map.setZoom(17);
  map.panTo(demoLocation);
  setStartPoint(demoLocation);
}


function startGpsTrainingDemo() {
  if (!IS_TRAINING_DEMO_VIEW || !latestDestination || gpsTrainingRoutePath.length < 2 || isGpsTrainingActive()) {
    if (!latestDestination || gpsTrainingRoutePath.length < 2) setGpsTrainingStatus("gps_training_select_route");
    return;
  }
  if (!window.trainingSurvey) {
    setGpsTrainingStatus("training_survey_load_failed");
    return;
  }
  if (!ensureGpsTrainingResearchConsent(startGpsTrainingDemo, true)) return;
  setAppMode("training");
  clearGpsTrainingMap();
  gpsTrainingPoints = [];
  gpsTrainingDistanceMeters = 0;
  gpsTrainingStartedAt = Date.now();
  gpsTrainingStoppedAt = null;
  gpsTrainingSessionId = `demo-${createGpsTrainingSessionId(gpsTrainingStartedAt)}`;
  gpsTrainingSessionConsent = window.trainingResearchConsent.getRecord();
  gpsTrainingContinuationConsent = null;
  gpsTrainingDatabaseState = "idle";
  gpsTrainingIsDemo = true;
  gpsTrainingSessionMethod = "with_app";
  window.trainingSurvey.beginTrial({
    id: gpsTrainingSessionId, method: gpsTrainingSessionMethod, isDemo: gpsTrainingIsDemo,
    consent: gpsTrainingSessionConsent,
    destination: latestDestination ? {
      name: getDisplayNameFor(latestDestination),
      latitude: latestDestination.location.lat, longitude: latestDestination.location.lng
    } : null,
    origin: startMarker ? {
      latitude: startMarker.getPosition().lat(), longitude: startMarker.getPosition().lng()
    } : null
  });
  gpsTrainingDemoCursor = 0;
  document.getElementById("gps-training-panel").open = true;
  const stepSize = Math.max(1, Math.ceil(gpsTrainingRoutePath.length / 20));
  const advanceDemo = () => {
    const routePoint = gpsTrainingRoutePath[Math.min(gpsTrainingDemoCursor, gpsTrainingRoutePath.length - 1)];
    handleGpsTrainingPosition({
      timestamp: Date.now(),
      coords: { latitude: routePoint.lat, longitude: routePoint.lng, accuracy: 5, altitude: null, heading: null, speed: 1.2 },
    });
    if (gpsTrainingDemoCursor >= gpsTrainingRoutePath.length - 1) {
      if (gpsTrainingDemoTimerId !== null) clearInterval(gpsTrainingDemoTimerId);

      openGpsTrainingArrivalDialog();
      return;
    }
    gpsTrainingDemoCursor = Math.min(gpsTrainingRoutePath.length - 1, gpsTrainingDemoCursor + stepSize);
  };
  gpsTrainingDemoTimerId = window.setInterval(advanceDemo, 900);
  gpsTrainingTimerId = window.setInterval(updateGpsTrainingUI, 1000);
  setGpsTrainingStatus("gps_training_demo_recording");
  requestGpsTrainingWakeLock();
  advanceDemo();
}
















function stopGpsTraining() {
  if (!isGpsTrainingActive()) return;
  const wasDemo = gpsTrainingIsDemo;
  if (gpsTrainingWatchId !== null) navigator.geolocation.clearWatch(gpsTrainingWatchId);
  gpsTrainingWatchId = null;
  if (gpsTrainingDemoTimerId !== null) clearInterval(gpsTrainingDemoTimerId);
  gpsTrainingDemoTimerId = null;
  stopGpsTrainingOrientation();
  resetGpsTrainingCameraFollow();
  resetGpsTrainingMapHeading();
  releaseGpsTrainingWakeLock();
  if (gpsTrainingTimerId !== null) clearInterval(gpsTrainingTimerId);
  gpsTrainingTimerId = null;
  gpsTrainingStoppedAt = Date.now();
  window.trainingSurvey?.saveDraft();
  setGpsTrainingStatus(wasDemo ? "gps_training_demo_finished"
    : isSelfGuidedGpsTraining() ? "training_method_self_stop" : "gps_training_finished");
  if (isSelfGuidedGpsTraining()) window.setTimeout(openGpsTrainingSelfFinish, 0);
  else window.setTimeout(() => window.trainingSurvey?.openPost(), 0);
}
















function getFinishedGpsTrainingDraft() {
  if (!gpsTrainingStoppedAt || !gpsTrainingPoints.length || gpsTrainingIsDemo ||
      gpsTrainingDatabaseState === "saved") return null;
  return {
    startedAt: gpsTrainingStartedAt,
    stoppedAt: gpsTrainingStoppedAt,
    points: gpsTrainingPoints,
    distanceMeters: gpsTrainingDistanceMeters
  };
}

function restoreFinishedGpsTrainingDraft(record, trial) {
  if (isGpsTrainingActive() || gpsTrainingDatabaseState === "saving" || !trial?.id || trial.isDemo ||
      !["with_app", "without_app"].includes(trial.method) || !record?.points?.length ||
      !Number.isFinite(record.startedAt) || !Number.isFinite(record.stoppedAt) ||
      !Number.isFinite(record.distanceMeters) || record.stoppedAt < record.startedAt) return false;
  if (!window.trainingResearchConsent.resume(trial.consent)) return false;
  gpsTrainingMethod = gpsTrainingSessionMethod = trial.method;
  gpsTrainingSessionId = trial.id;
  gpsTrainingSessionConsent = window.trainingResearchConsent.getRecord();
  gpsTrainingStartedAt = record.startedAt;
  gpsTrainingStoppedAt = record.stoppedAt;
  gpsTrainingPoints = record.points;
  gpsTrainingDistanceMeters = record.distanceMeters;
  gpsTrainingDatabaseState = "idle";
  gpsTrainingIsDemo = false;
  setAppMode("training");
  setGpsTrainingStatus(trial.method === "without_app" ? "training_method_self_stop" : "gps_training_finished");
  return true;
}

async function uploadGpsTrainingToDatabase(feedback = null) {
  if (!gpsTrainingSessionConsent) return false;
  if (isGpsTrainingActive() || gpsTrainingIsDemo || gpsTrainingPoints.length === 0 ||
      gpsTrainingDatabaseState === "saving" || gpsTrainingDatabaseState === "saved") return false;
  if (typeof saveGpsTrainingLog !== "function") {
    setGpsTrainingStatus("gps_training_upload_failed");
    return false;
  }
















  gpsTrainingDatabaseState = "saving";
  setGpsTrainingStatus("gps_training_uploading");
  try {
    const endedAt = gpsTrainingStoppedAt || Date.now();
    const survey = window.trainingSurvey?.payload(feedback);
    if (!survey) throw new Error("training_survey_unavailable");
    await saveGpsTrainingLog({
      trainingId: gpsTrainingSessionId,
      trainingMethod: gpsTrainingSessionMethod,
      startedAt: new Date(gpsTrainingStartedAt).toISOString(),
      endedAt: new Date(endedAt).toISOString(),
      elapsedSeconds: Math.max(0, Math.round((endedAt - gpsTrainingStartedAt) / 1000)),
      distanceMeters: gpsTrainingDistanceMeters,
      points: gpsTrainingPoints,
      survey,
      contactEmail: feedback?.contactEmail || null,
    });
    gpsTrainingDatabaseState = "saved";
    window.trainingSurvey?.clearSavedDraft();
    setGpsTrainingStatus("gps_training_uploaded");
    return true;
  } catch (error) {
    gpsTrainingDatabaseState = "idle";
    setGpsTrainingStatus(error?.message === "gps_training_setup_required"
      ? "training_method_setup_required" : "gps_training_upload_failed");
    return false;
  }
}
function resetGpsTrainingCameraFollow() {
  clearTimeout(gpsTrainingRecenterTimer);
  gpsTrainingRecenterTimer = null;
  gpsTrainingCameraPaused = false;
  gpsTrainingMapDragging = false;
  gpsTrainingMapPinching = false;
  directionsRenderer?.setOptions({ preserveViewport: false });
}

function setupGpsTrainingCameraFollow() {
  const isNavigating = () => isGpsTrainingActive() && !isSelfGuidedGpsTraining();
  const pauseFollow = () => {
    clearTimeout(gpsTrainingRecenterTimer);
    gpsTrainingRecenterTimer = null;
    gpsTrainingCameraPaused = true;
  };
  const resumeAfterIdle = () => {
    if (!isNavigating() || gpsTrainingMapDragging || gpsTrainingMapPinching) return;
    pauseFollow();
    gpsTrainingRecenterTimer = setTimeout(() => {
      gpsTrainingRecenterTimer = null;
      gpsTrainingCameraPaused = false;
      if (!isNavigating()) return;
      const position = gpsTrainingMarker?.getPosition();
      if (!position) return;
      map.panTo(position);
      const mapHeading = rotateGpsTrainingMapToHeading(gpsTrainingDisplayHeading);
      const markerHeading = getGpsTrainingMarkerScreenHeading(gpsTrainingDisplayHeading, mapHeading);
      gpsTrainingMarker.setIcon(createGpsTrainingNavigationIcon(markerHeading));
    }, GPS_TRAINING_RECENTER_DELAY_MS);
  };
  map.addListener("dragstart", () => {
    if (!isNavigating()) return;
    gpsTrainingMapDragging = true;
    pauseFollow();
  });
  map.addListener("dragend", () => {
    gpsTrainingMapDragging = false;
    resumeAfterIdle();
  });
  map.getDiv().addEventListener("wheel", resumeAfterIdle, { passive: true });
  // 2本指ズームの開始・終了でも位置追従の待ち時間を取り直す。
  map.getDiv().addEventListener("touchstart", (event) => {
    if (!isNavigating() || event.touches.length < 2) return;
    gpsTrainingMapPinching = true;
    pauseFollow();
  }, { passive: true });
  const onPinchEnd = (event) => {
    if (!gpsTrainingMapPinching || event.touches.length >= 2) return;
    gpsTrainingMapPinching = false;
    resumeAfterIdle();
  };
  map.getDiv().addEventListener("touchend", onPinchEnd, { passive: true });
  map.getDiv().addEventListener("touchcancel", onPinchEnd, { passive: true });
}

function setupGpsTraining() {
  setupGpsTrainingCameraFollow();
  setupGpsTrainingSurveyPreview();
  const sentDialog = document.getElementById("training-survey-sent-dialog");
  document.getElementById("training-survey-sent-return")?.addEventListener("click", () => sentDialog.close());
  sentDialog?.addEventListener("close", finishGpsTrainingExperience);
  document.addEventListener("visibilitychange", handleGpsTrainingVisibilityChange);
  const finishDialog = document.getElementById("training-self-finish-dialog");
  document.getElementById("training-self-finish-next")?.addEventListener("click", () => finishSelfGuidedTraining("with_app"));
  document.getElementById("training-self-finish-exit")?.addEventListener("click", () => finishSelfGuidedTraining(null));
  finishDialog?.addEventListener("cancel", (event) => {
    if (finishDialog.getAttribute("aria-busy") === "true") event.preventDefault();
  });
  const methodDialog = document.getElementById("training-method-dialog");
  methodDialog?.querySelectorAll("[data-training-method]").forEach((button) => {
    button.addEventListener("click", () => {
      if (button.dataset.trainingMethod === "survey_only") {
        if (!openGpsTrainingSurveyPreview("training-method-dialog")) return;
        methodDialog.close();
        return;
      }
      if (!chooseGpsTrainingMethod(button.dataset.trainingMethod)) return;
      methodDialog.close();
      const next = gpsTrainingMethodCallback;
      gpsTrainingMethodCallback = null;
      next?.();
    });
  });
  const cancelMethod = () => {
    methodDialog?.close();
    gpsTrainingMethodCallback = null;
    const welcome = document.getElementById("welcome-dialog");
    if (welcome && !welcome.open) welcome.showModal();
  };
  document.getElementById("training-method-back")?.addEventListener("click", cancelMethod);
  methodDialog?.addEventListener("cancel", (event) => { event.preventDefault(); cancelMethod(); });
  document.getElementById("gps-training-start")?.addEventListener("click", startGpsTraining);
  document.getElementById("gps-training-stop")?.addEventListener("click", stopGpsTraining);
  document.getElementById("gps-training-demo")?.addEventListener("click", startGpsTrainingDemo);
















  document.getElementById("gps-training-upload")?.addEventListener("click", () => {
    if (gpsTrainingSessionMethod === "without_app") openGpsTrainingSelfFinish();
    else window.trainingSurvey?.openPost();
  });
  document.getElementById("training-feedback-close")?.addEventListener("click", () => {
    document.getElementById("training-feedback-dialog")?.close();
  });
  document.getElementById("training-feedback-save")?.addEventListener("click", () => window.trainingSurvey?.submit(true));
  document.getElementById("training-feedback-skip")?.addEventListener("click", () => {
    window.trainingSurvey?.submit(document.getElementById("training-feedback-contact")?.hidden === false, { skipEmail: true });
  });
  document.getElementById("training-feedback-dialog")?.addEventListener("cancel", (event) => {
    if (gpsTrainingDatabaseState === "saving" || window.trainingSurvey?.isSaving()) event.preventDefault();
  });
  document.getElementById("gps-training-arrival-confirm")?.addEventListener("click", () => {
    const dialog = document.getElementById("gps-training-arrival-dialog");
    if (dialog?.open) dialog.close();
    stopGpsTraining();
  });
  document.getElementById("gps-training-arrival-continue")?.addEventListener("click", dismissGpsTrainingArrivalDialog);
  document.getElementById("gps-training-arrival-dialog")?.addEventListener("cancel", (event) => {
    event.preventDefault();
    if (!gpsTrainingIsDemo) dismissGpsTrainingArrivalDialog();
  });
  document.getElementById("gps-training-panel")?.addEventListener("toggle", () => {
    if (typeof updateLayoutHeightVars === "function") updateLayoutHeightVars();
  });
  updateGpsTrainingUI();
}
















/* ========== 地域情報の質問・確認・投稿 ========== */
// 送信状態に応じて操作と案内を更新する。
function updateReportSubmitUI() {
  const dialog = document.getElementById("report-dialog");
  if (!dialog) return;
  const sending = reportSubmitState === "sending";
  const success = reportSubmitState === "success";
  const uncertain = reportSubmitState === "uncertain";
  dialog.setAttribute("aria-busy", String(sending));
  dialog.querySelectorAll("button").forEach(button => { button.disabled = sending; });
  dialog.querySelectorAll("[data-report-choice]").forEach(button => {
    button.disabled = sending || success || uncertain;
  });
  const comment = document.getElementById("report-comment");
  if (comment) comment.disabled = sending || success || uncertain;
  const reasons = document.getElementById("report-reasons");
  if (reasons) reasons.disabled = sending || success || uncertain;
  const conditions = document.getElementById("report-conditions");
  if (conditions) conditions.disabled = sending || success || uncertain || reportDraft?.answer !== "depends";
  const review = document.getElementById("report-review-button");
  const submit = document.getElementById("report-submit-button");
  const edit = document.getElementById("report-edit-button");
  const cancel = document.getElementById("report-cancel");
  if (review) review.disabled = sending || success || !reportDraft?.answer;
  if (edit) edit.disabled = sending || success || uncertain;
  if (submit) {
    submit.disabled = sending || success || !reportDraft?.answer;
    submit.textContent = t(sending ? "report_sending" : success ? "report_sent" :
      (uncertain || reportSubmitState === "error") ? "report_retry" : "report_submit");
  }
  if (cancel) cancel.textContent = t(success ? "report_close" : "report_cancel");
  const status = document.getElementById("report-submit-status");
  const key = { sending: "report_sending", success: "report_success",
    error: "report_failed", uncertain: "report_uncertain" }[reportSubmitState];
  if (status) status.textContent = key ? t(key) : "";
  const note = document.getElementById("report-note");
  if (note) note.hidden = success;
}
















async function submitReport() {
  const dialog = document.getElementById("report-dialog");
  const review = document.getElementById("report-review-step");
  if (!dialog?.open || review?.hidden || appMode !== "report" || !reportDraft?.answer ||
      reportSubmitState === "sending" || reportSubmitState === "success") return;
  reportSubmitState = "sending";
  updateReportSubmitUI();
  try {
    if (!reportSubmitPayload) {
      reportSubmitPayload = {
        id: crypto.randomUUID(),
        target_type: "road_point",
        latitude: reportDraft.location.lat,
        longitude: reportDraft.location.lng,
        evaluation: reportDraft.answer,
        comment: reportDraft.comment.trim() || null,
        reason_codes: [...reportDraft.reason_codes],
        condition_codes: reportDraft.answer === "depends" ? [...reportDraft.condition_codes] : [],
      };
    }
    const savedReport = await saveCommunityReport(reportSubmitPayload);
    communityCurrentUserId = savedReport.contributor_user_id;
    reportSubmitPayload = savedReport;
    reportSubmitState = "success";
    addCommunityReportMarker(savedReport);
    clearReportMarker();
  } catch (error) {
    // 4xxは拒否が確定。通信切断や5xxは保存済みの可能性があるため内容を固定する。
    const rejected = (error.status >= 400 && error.status < 500) ||
      error.message === "invalid_report" || !reportSubmitPayload;
    reportSubmitState = rejected ? "error" : "uncertain";
    if (rejected) reportSubmitPayload = null;
  } finally {
    updateReportSubmitUI();
    document.getElementById("report-submit-status")?.focus();
  }
}
















function clearReportMarker() {
  if (reportMarker) {
    reportMarker.setMap(null);
    reportMarker = null;
  }
}
















function getCommunityReportMarkerIcon(evaluation) {
  const colors = { use: "#16833b", depends: "#e68a00", avoid: "#c62828" };
  return {
    path: google.maps.SymbolPath.CIRCLE,
    scale: 7,
    fillColor: colors[evaluation],
    fillOpacity: 0.9,
    strokeColor: "#ffffff",
    strokeWeight: 2,
  };
}
















function addCommunityReportMarker(report) {
  const id = String(report?.id || "");
  const lat = Number(report?.latitude);
  const lng = Number(report?.longitude);
  const evaluation = report?.evaluation;
  if (!id || !Number.isFinite(lat) || !Number.isFinite(lng) ||
      !["use", "depends", "avoid"].includes(evaluation) ||
      communityReportMarkers.some((entry) => entry.id === id)) return;
















  const marker = new google.maps.Marker({
    position: { lat, lng },
    map: appMode === "report" ? map : null,
    title: t("report_saved_marker", { answer: t("report_" + evaluation) }),
    clickable: true,
    zIndex: 600,
    icon: getCommunityReportMarkerIcon(evaluation),
  });
  marker.addListener("click", () => {
    if (appMode === "report") openCommunityReportPopup(report, marker);
  });
  communityReportMarkers.push({ id, marker, report });
}
















function createCommunityReportVoteUI(report) {
  const section = document.createElement("div");
  section.className = "community-report-votes";
















  const title = document.createElement("p");
  title.className = "community-report-votes-title";
  title.textContent = t("report_vote_title");
















  const actions = document.createElement("div");
  actions.className = "community-report-vote-actions";
  const agreeButton = document.createElement("button");
  agreeButton.type = "button";
  agreeButton.className = "community-report-vote-button agree";
  const disagreeButton = document.createElement("button");
  disagreeButton.type = "button";
  disagreeButton.className = "community-report-vote-button disagree";
















  const status = document.createElement("p");
  status.className = "community-report-vote-status";
  status.setAttribute("role", "status");
  status.setAttribute("aria-live", "polite");
















  let summary = { agree_count: 0, disagree_count: 0, my_vote: null };
  let ready = false;
  let busy = false;
















  const render = () => {
    agreeButton.textContent = t("report_vote_agree", { count: fmtNum(summary.agree_count) });
    disagreeButton.textContent = t("report_vote_disagree", { count: fmtNum(summary.disagree_count) });
    agreeButton.classList.toggle("active", summary.my_vote === "agree");
    disagreeButton.classList.toggle("active", summary.my_vote === "disagree");
    agreeButton.setAttribute("aria-pressed", String(summary.my_vote === "agree"));
    disagreeButton.setAttribute("aria-pressed", String(summary.my_vote === "disagree"));
    agreeButton.disabled = busy || !ready;
    disagreeButton.disabled = busy || !ready;
  };
















  const loadVotes = async () => {
    status.textContent = t("report_vote_loading");
    render();
    try {
      summary = await loadCommunityReportVoteSummary(report.id);
      ready = true;
      status.textContent = t("report_vote_hint");
    } catch (_) {
      status.textContent = t("report_vote_failed");
    }
    render();
  };
















  const submitVote = async (vote) => {
    if (!ready || busy) return;
    busy = true;
    status.textContent = t("report_vote_saving");
    render();
    try {
      const nextVote = summary.my_vote === vote ? null : vote;
      summary = await setCommunityReportVote(report.id, nextVote);
      status.textContent = t("report_vote_hint");
    } catch (_) {
      status.textContent = t("report_vote_failed");
    } finally {
      busy = false;
      render();
    }
  };
















  agreeButton.addEventListener("click", () => submitVote("agree"));
  disagreeButton.addEventListener("click", () => submitVote("disagree"));
  actions.append(agreeButton, disagreeButton);
  section.append(title, actions, status);
  void loadVotes();
  return section;
}
function openCommunityReportPopup(report, marker) {
  const content = document.createElement("div");
  content.className = "community-report-popup";
  const title = document.createElement("h3");
  title.textContent = t("report_popup_title");
  const details = document.createElement("dl");
  const addDetail = (label, value) => {
    const term = document.createElement("dt");
    term.textContent = label;
    const description = document.createElement("dd");
    description.textContent = value;
    details.append(term, description);
  };
















  addDetail(t("report_popup_answer"), t("report_" + report.evaluation));
  const separator = LANG === "ja" ? "、" : ", ";
  if (report.evaluation === "depends") {
    const conditions = (report.condition_codes || []).map((code) => t("report_condition_" + code));
    addDetail(t("report_conditions"), conditions.join(separator) || t("report_no_conditions"));
  } else {
    const reasons = (report.reason_codes || []).map((code) => t("report_reason_" + code));
    addDetail(t("report_reasons"), reasons.join(separator) || t("report_no_reasons"));
  }
  addDetail(t("report_comment"), String(report.comment || "").trim() || t("report_no_comment"));
















  content.append(title, details);
  content.appendChild(createCommunityReportVoteUI(report));
  if (communityCurrentUserId && report.contributor_user_id === communityCurrentUserId) {
    const editButton = document.createElement("button");
    editButton.type = "button";
    editButton.className = "community-report-popup-edit";
    editButton.textContent = t("report_owner_edit");
    editButton.addEventListener("click", () => openCommunityReportEditor(report, marker));
    content.appendChild(editButton);
  }
  if (!communityReportInfoWindow) {
    communityReportInfoWindow = new google.maps.InfoWindow({ maxWidth: 300 });
  }
  communityReportInfoWindow.setContent(content);
  communityReportInfoWindow.open(map, marker);
}
















function openCommunityReportEditor(report, marker) {
  const content = document.createElement("div");
  content.className = "community-report-popup community-report-editor";
  const title = document.createElement("h3");
  title.textContent = t("report_owner_edit");
















  const evaluationLabel = document.createElement("label");
  evaluationLabel.textContent = t("report_popup_answer");
  const evaluationSelect = document.createElement("select");
  ["use", "depends", "avoid"].forEach((value) => {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = t("report_" + value);
    option.selected = report.evaluation === value;
    evaluationSelect.appendChild(option);
  });
  evaluationLabel.appendChild(evaluationSelect);
















  const choices = document.createElement("fieldset");
  const choicesLegend = document.createElement("legend");
  const choicesBody = document.createElement("div");
  choices.append(choicesLegend, choicesBody);
















  const renderChoices = () => {
    choicesBody.replaceChildren();
    const evaluation = evaluationSelect.value;
    const isDepends = evaluation === "depends";
    choicesLegend.textContent = t(isDepends ? "report_conditions_label" : "report_reasons_label");
    const codes = isDepends
      ? COMMUNITY_REPORT_CONDITION_CODES
      : (COMMUNITY_REPORT_REASON_OPTIONS[evaluation] || []);
    const selected = evaluation === report.evaluation
      ? (isDepends ? report.condition_codes : report.reason_codes) || []
      : [];
    codes.forEach((code) => {
      const label = document.createElement("label");
      label.className = "community-report-editor-option";
      const input = document.createElement("input");
      input.type = "checkbox";
      input.value = code;
      input.checked = selected.includes(code);
      const text = document.createElement("span");
      text.textContent = t((isDepends ? "report_condition_" : "report_reason_") + code);
      label.append(input, text);
      choicesBody.appendChild(label);
    });
  };
  evaluationSelect.addEventListener("change", renderChoices);
  renderChoices();
















  const commentLabel = document.createElement("label");
  commentLabel.textContent = t("report_comment_label");
  const comment = document.createElement("textarea");
  comment.maxLength = 500;
  comment.rows = 3;
  comment.value = report.comment || "";
  commentLabel.appendChild(comment);
















  const actions = document.createElement("div");
  actions.className = "community-report-editor-actions";
  const saveButton = document.createElement("button");
  saveButton.type = "button";
  saveButton.className = "community-report-editor-save";
  saveButton.textContent = t("report_update");
  const cancelButton = document.createElement("button");
  cancelButton.type = "button";
  cancelButton.textContent = t("report_cancel");
  const deleteButton = document.createElement("button");
  deleteButton.type = "button";
  deleteButton.className = "community-report-editor-delete";
  deleteButton.textContent = t("report_delete");
  const status = document.createElement("p");
  status.className = "community-report-editor-status";
  status.setAttribute("role", "status");
















  saveButton.addEventListener("click", async () => {
    const evaluation = evaluationSelect.value;
    const selectedCodes = Array.from(choicesBody.querySelectorAll("input:checked"), (input) => input.value);
    const changes = {
      evaluation,
      reason_codes: evaluation === "depends" ? [] : selectedCodes,
      condition_codes: evaluation === "depends" ? selectedCodes : [],
      comment: comment.value.trim() || null,
    };
    saveButton.disabled = true;
    cancelButton.disabled = true;
    deleteButton.disabled = true;
    saveButton.textContent = t("report_update_saving");
    status.textContent = "";
    try {
      const updated = await updateCommunityReport(report.id, changes);
      Object.assign(report, updated);
      marker.setIcon(getCommunityReportMarkerIcon(report.evaluation));
      marker.setTitle(t("report_saved_marker", { answer: t("report_" + report.evaluation) }));
      openCommunityReportPopup(report, marker);
    } catch (_) {
      status.textContent = t("report_update_failed");
      saveButton.disabled = false;
      cancelButton.disabled = false;
      deleteButton.disabled = false;
      saveButton.textContent = t("report_update");
    }
  });
  cancelButton.addEventListener("click", () => openCommunityReportPopup(report, marker));
  deleteButton.addEventListener("click", async () => {
    if (!window.confirm(t("report_delete_confirm"))) return;
    saveButton.disabled = true;
    cancelButton.disabled = true;
    deleteButton.disabled = true;
    deleteButton.textContent = t("report_delete_deleting");
    status.textContent = "";
    try {
      await deleteCommunityReport(report.id);
      marker.setMap(null);
      communityReportMarkers = communityReportMarkers.filter((item) => item.id !== report.id);
      communityReportInfoWindow.close();
    } catch (_) {
      status.textContent = t("report_delete_failed");
      saveButton.disabled = false;
      cancelButton.disabled = false;
      deleteButton.disabled = false;
      deleteButton.textContent = t("report_delete");
    }
  });
















  actions.append(saveButton, cancelButton);
  content.append(title, evaluationLabel, choices, commentLabel, actions, deleteButton, status);
  communityReportInfoWindow.setContent(content);
  communityReportInfoWindow.open(map, marker);
}
















async function loadCommunityReportMarkers() {
  const refreshButton = document.getElementById("refresh-community-reports");
  try {
    communityCurrentUserId = await getCommunityUserId();
    const reports = await loadCommunityReportLocations();
    reports.forEach(addCommunityReportMarker);
  } catch (error) {
    console.warn("投稿地点を読み込めませんでした。", error?.message || "unknown_error");
  } finally {
    if (refreshButton) refreshButton.disabled = false;
  }
}
















async function refreshCommunityReportMarkers() {
  const button = document.getElementById("refresh-community-reports");
  const status = document.getElementById("community-report-refresh-status");
  if (button?.disabled) return;
  if (button) {
    button.disabled = true;
    button.textContent = t("report_refreshing");
  }
  if (status) status.textContent = "";
  try {
    const reports = await loadCommunityReportLocations();
    communityReportInfoWindow?.close();
    communityReportMarkers.forEach(({ marker }) => marker.setMap(null));
    communityReportMarkers = [];
    reports.forEach(addCommunityReportMarker);
    setCommunityReportMarkersVisible(appMode === "report");
    if (status) status.textContent = t("report_refresh_done", { count: fmtNum(reports.length) });
  } catch (_) {
    if (status) status.textContent = t("report_refresh_failed");
  } finally {
    if (button) {
      button.disabled = false;
      button.textContent = t("report_refresh");
    }
  }
}
















function setCommunityReportMarkersVisible(visible) {
  communityReportMarkers.forEach(({ marker }) => marker.setMap(visible ? map : null));
  if (!visible) communityReportInfoWindow?.close();
}
















// ボタンの選択状態を、文章でも確認できるようにする。
function updateReportSelection() {
  const summary = document.getElementById("report-selection");
  if (!summary) return;
  const answer = reportDraft?.answer;
  summary.textContent = answer
    ? t("report_selected", { answer: t("report_" + answer) })
    : t("report_unselected");
  const reviewButton = document.getElementById("report-review-button");
  if (reviewButton) reviewButton.disabled = !answer;
  const reviewAnswer = document.getElementById("report-review-answer");
  const availableReasons = COMMUNITY_REPORT_REASON_OPTIONS[answer] || [];
  const reasons = document.getElementById("report-reasons");
  if (reasons) reasons.hidden = availableReasons.length === 0;
  const reasonCodes = reportDraft?.reason_codes || [];
  document.querySelectorAll("[data-report-reason]").forEach(input => {
    input.checked = reasonCodes.includes(input.value);
    input.closest("label").hidden = !availableReasons.includes(input.value);
  });
  // 回答ごとの順番で並べ直し、「その他」を常に最後にする。
  const reasonOptions = document.getElementById("report-reason-options");
  availableReasons.forEach(code => {
    const input = document.querySelector('[data-report-reason="' + code + '"]');
    if (input && reasonOptions) reasonOptions.append(input.closest("label"));
  });
  const reviewReasons = document.getElementById("report-review-reasons");
  const reviewReasonsLabel = document.getElementById("report-review-reasons-label");
  if (reviewReasonsLabel) reviewReasonsLabel.hidden = availableReasons.length === 0;
  if (reviewReasons) reviewReasons.hidden = availableReasons.length === 0;
  if (reviewReasons) reviewReasons.textContent = reasonCodes.length
    ? reasonCodes.map(code => t("report_reason_" + code)).join(LANG === "ja" ? "、" : ", ")
    : t("report_no_reasons");
  const depends = answer === "depends";
  const conditionCodes = depends ? (reportDraft?.condition_codes || []) : [];
  const conditions = document.getElementById("report-conditions");
  if (conditions) conditions.hidden = !depends;
  document.querySelectorAll("[data-report-condition]").forEach(input => {
    input.checked = conditionCodes.includes(input.value);
  });
  const reviewConditions = document.getElementById("report-review-conditions");
  const reviewConditionsLabel = document.getElementById("report-review-conditions-label");
  if (reviewConditionsLabel) reviewConditionsLabel.hidden = !depends;
  if (reviewConditions) {
    reviewConditions.hidden = !depends;
    reviewConditions.textContent = conditionCodes.length
      ? conditionCodes.map(code => t("report_condition_" + code)).join(LANG === "ja" ? "、" : ", ")
      : t("report_no_conditions");
  }
  const reviewComment = document.getElementById("report-review-comment");
  if (reviewComment) reviewComment.textContent = reportDraft?.comment?.trim() || t("report_no_comment");
  const reviewLocation = document.getElementById("report-review-location");
  if (reviewAnswer) reviewAnswer.textContent = answer ? t("report_" + answer) : "";
  if (reviewLocation) reviewLocation.textContent = reportDraft
    ? `${reportDraft.location.lat.toFixed(6)}, ${reportDraft.location.lng.toFixed(6)}`
    : "";
  updateReportSubmitUI();
}
















// 同じダイアログ内で切り替え、確認・修正の間は下書きと仮ピンを保持する。
function setReportReview(showReview, moveFocus = true) {
  if (["sending", "success", "uncertain"].includes(reportSubmitState)) return;
  const dialog = document.getElementById("report-dialog");
  const answerStep = document.getElementById("report-answer-step");
  const reviewStep = document.getElementById("report-review-step");
  if (!dialog || !answerStep || !reviewStep) return;
  const reviewing = Boolean(showReview && reportDraft?.answer);
  answerStep.hidden = reviewing;
  reviewStep.hidden = !reviewing;
  dialog.setAttribute("aria-labelledby", reviewing ? "report-review-title" : "report-question");
  if (moveFocus && dialog.open) {
    const target = reviewing
      ? document.getElementById("report-review-title")
      : dialog.querySelector('[data-report-choice][aria-pressed="true"]');
    target?.focus();
  }
}
















// 質問を終了したら、下書き・仮ピン・選択表示をまとめて破棄する。
function clearReportDraft() {
  reportSubmitState = "idle";
  reportSubmitPayload = null;
  reportDraft = null;
  const comment = document.getElementById("report-comment");
  if (comment) comment.value = "";
  setReportReview(false, false);
  clearReportMarker();
  document.querySelectorAll("#report-dialog [data-report-choice]").forEach(button => {
    button.setAttribute("aria-pressed", "false");
  });
  updateReportSelection();
}
















function openReportQuestion(location) {
  const dialog = document.getElementById("report-dialog");
  if (!dialog || appMode !== "report" || !location || reportSubmitState === "sending") return;
















  const lat = typeof location.lat === "function" ? location.lat() : location.lat;
  const lng = typeof location.lng === "function" ? location.lng() : location.lng;
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
















  // 新しい地点の下書きを作る。以前の回答は引き継がない。
  reportSubmitState = "idle";
  reportSubmitPayload = null;
  reportDraft = { location: { lat, lng }, answer: null, comment: "", reason_codes: [], condition_codes: [] };
  const comment = document.getElementById("report-comment");
  if (comment) comment.value = "";
















  // 避難用の出発ピンとは別に、投稿対象の位置だけを示す。
  clearReportMarker();
  reportMarker = new google.maps.Marker({
    position: location,
    map: map,
    title: t("report_location"),
    label: "?",
    clickable: false,
    zIndex: 1000,
  });
















  // 地図をタップするたびに、前回の選択をリセットする。
  dialog.querySelectorAll("[data-report-choice]").forEach(button => {
    button.setAttribute("aria-pressed", "false");
  });
  updateReportSelection();
  setReportReview(false, false);
  if (!dialog.open) dialog.showModal();
}
















function setupReportDialog() {
  const dialog = document.getElementById("report-dialog");
  if (!dialog) return;
















  const choices = dialog.querySelectorAll("[data-report-choice]");
  choices.forEach(button => {
    button.addEventListener("click", () => {
      if (!reportDraft || appMode !== "report" || !dialog.open ||
          ["sending", "success", "uncertain"].includes(reportSubmitState)) return;
      reportSubmitState = "idle";
      reportSubmitPayload = null;
      const nextAnswer = button.getAttribute("data-report-choice");
      if (reportDraft.answer !== nextAnswer) reportDraft.reason_codes = [];
      reportDraft.answer = nextAnswer;
      // 条件は「状況による」専用。他の回答へ変えたら解除する。
      if (reportDraft.answer !== "depends") reportDraft.condition_codes = [];
      // 下書きに合わせて選択状態と確認文を更新する。通信・保存は行わない。
      choices.forEach(choice => {
        choice.setAttribute("aria-pressed", String(choice === button));
      });
      updateReportSelection();
    });
  });
  // 保存コードと表示名を分ける。表示名だけの変更では過去のコードを変えない。
  const reasonOptions = document.getElementById("report-reason-options");
  [...new Set(Object.values(COMMUNITY_REPORT_REASON_OPTIONS).flat())].forEach(code => {
    const label = document.createElement("label");
    const input = document.createElement("input");
    input.type = "checkbox";
    input.value = code;
    input.setAttribute("data-report-reason", code);
    const text = document.createElement("span");
    text.setAttribute("data-i18n", "report_reason_" + code);
    text.textContent = t("report_reason_" + code);
    label.append(input, text);
    reasonOptions.append(label);
    input.addEventListener("change", () => {
      if (!reportDraft || !dialog.open || appMode !== "report" ||
          ["sending", "success", "uncertain"].includes(reportSubmitState)) return;
      const available = COMMUNITY_REPORT_REASON_OPTIONS[reportDraft.answer] || [];
      reportDraft.reason_codes = Array.from(reasonOptions.querySelectorAll("input:checked"), item => item.value)
        .filter(code => available.includes(code));
      reportSubmitPayload = null;
      reportSubmitState = "idle";
      updateReportSelection();
    });
  });
  const conditionOptions = document.getElementById("report-condition-options");
  COMMUNITY_REPORT_CONDITION_CODES.forEach(code => {
    const label = document.createElement("label");
    const input = document.createElement("input");
    input.type = "checkbox";
    input.value = code;
    input.setAttribute("data-report-condition", code);
    const text = document.createElement("span");
    text.setAttribute("data-i18n", "report_condition_" + code);
    text.textContent = t("report_condition_" + code);
    label.append(input, text);
    conditionOptions.append(label);
    input.addEventListener("change", () => {
      if (!reportDraft || !dialog.open || appMode !== "report" || reportDraft.answer !== "depends" ||
          ["sending", "success", "uncertain"].includes(reportSubmitState)) return;
      reportDraft.condition_codes = Array.from(conditionOptions.querySelectorAll("input:checked"), item => item.value);
      reportSubmitPayload = null;
      reportSubmitState = "idle";
      updateReportSelection();
    });
  });
  document.getElementById("report-comment").addEventListener("input", event => {
    if (!reportDraft || !dialog.open || appMode !== "report" ||
        ["sending", "success", "uncertain"].includes(reportSubmitState)) return;
    reportDraft.comment = event.target.value;
    reportSubmitPayload = null;
    reportSubmitState = "idle";
    updateReportSelection();
  });
  document.getElementById("report-review-button").addEventListener("click", () => {
    if (appMode !== "report" || !dialog.open || !reportDraft?.answer) return;
    updateReportSelection();
    setReportReview(true);
  });
  document.getElementById("report-edit-button").addEventListener("click", () => {
    setReportReview(false);
  });
  document.getElementById("report-submit-button").addEventListener("click", submitReport);
  dialog.addEventListener("cancel", event => {
    if (reportSubmitState === "sending") event.preventDefault();
  });
  document.getElementById("report-cancel").addEventListener("click", () => {
    if (reportSubmitState === "sending") return;
    dialog.close();
  });
  // キャンセルボタン・Escキーなど、質問を閉じたときに仮ピンを消す。
  dialog.addEventListener("close", () => {
    if (!dialog.open) clearReportDraft();
  });
}
















/* ========== アプリモード切り替え ========== */
















function isEvacuationRouteMode() {
  return appMode === "evacuation" || (appMode === "training" && !isSelfGuidedGpsTraining());
}
















// 現在のモードと言語に合わせて、ヘッダーの操作案内だけを更新する。
function updateModeGuidance() {
  const hint = document.querySelector('#app-header [data-i18n="header_subtext"]');
  const guidanceKey = appMode === "report"
    ? "header_report_subtext"
    : appMode === "tourism"
      ? "header_tourism_subtext"
      : gpsTrainingSurveyPreview === "example" ? "training_survey_preview_example_header"
      : gpsTrainingSurveyPreview === "nearby" ? "training_survey_preview_header"
      : appMode === "training" ? (isSelfGuidedGpsTraining() ? "training_method_self_header" : "header_training_subtext") : "header_subtext";
  if (hint) hint.textContent = t(guidanceKey);
  // 文の折り返しで高さが変わった場合も、地図がヘッダーに隠れないようにする。
  if (typeof updateLayoutHeightVars === "function") updateLayoutHeightVars();
}
















function setAppMode(mode) {
  if (reportSubmitState === "sending") return;
  if (isGpsTrainingActive() && mode !== "training") return;
  if (mode === "training" && !ensureGpsTrainingResearchConsent(() => setAppMode("training"))) return;
  if (mode === "training" && !gpsTrainingMethod) {
    openGpsTrainingMethodDialog(() => setAppMode("training"));
    return;
  }
  if (mode !== "training" && gpsTrainingSurveyPreview) {
    gpsTrainingSurveyPreview = null;
    clearGpsTrainingTrialMap();
    displayMessage(t("info_hint"));
  }
  appMode = ["report", "tourism", "training"].includes(mode) ? mode : "evacuation";
  const showingSurveyPreview = Boolean(gpsTrainingSurveyPreview);
  document.body.classList.toggle("gps-training-survey-preview", showingSurveyPreview);
  const surveyPreviewAction = document.getElementById("training-survey-preview-action");
  if (surveyPreviewAction) surveyPreviewAction.hidden = !showingSurveyPreview;
  const surveyPreviewExample = document.getElementById("training-survey-preview-example");
  if (surveyPreviewExample) surveyPreviewExample.hidden = gpsTrainingSurveyPreview !== "nearby";
  setEvacuationMarkerEmphasisForMode(appMode === "tourism");
  setCommunityReportMarkersVisible(appMode === "report");
  setTouristSpotMarkersVisible(appMode === "tourism");
  const tourismLegend = document.getElementById("tourism-map-legend");
  if (tourismLegend) tourismLegend.hidden = true;
  const tourismCategoryFilter = document.getElementById("tourism-category-filter");
  if (tourismCategoryFilter) tourismCategoryFilter.hidden = appMode !== "tourism";
  const reportLegend = document.getElementById("community-report-legend");
  if (reportLegend) reportLegend.hidden = appMode !== "report";
  const destinationLegend = document.getElementById("destination-map-legend");
  if (destinationLegend) {
    destinationLegend.hidden = !isEvacuationRouteMode();
  }
  const buildingListPanel = document.getElementById("building-list-panel");
  if (buildingListPanel) {
    buildingListPanel.hidden = appMode === "tourism" || appMode === "training";
    if (appMode === "tourism" || appMode === "training") buildingListPanel.open = false;
  }
  if (!isEvacuationRouteMode()) {
    clearBuildingLocation();
    if (startMarker) startMarker.setMap(null);
    startMarker = null;
    directionsRenderer?.setDirections({ routes: [] });
    latestDestination = null;
    lastDistanceMeters = null;
    lastDurationText = null;
    infoWindow?.close();
    displayMessage(t("info_hint"));
  }
  // 投稿時は地図を広く使う。入力値や折りたたみ状態は保持する。
  const buildingForm = document.getElementById("building-form");
  if (buildingForm) {
    buildingForm.hidden = !IS_BUILDING_ADMIN_VIEW || appMode !== "evacuation";
  }
  const trainingPanel = document.getElementById("gps-training-panel");
  if (trainingPanel) {
    trainingPanel.hidden = appMode !== "training" || showingSurveyPreview;
    if (!trainingPanel.hidden) trainingPanel.open = true;
  }
  const trainingStep = document.getElementById("gps-training-step");
  if (trainingStep) trainingStep.hidden = appMode !== "training" || showingSurveyPreview;
  const openGoogleMapsButton = document.getElementById("open-google-maps-button");
  if (openGoogleMapsButton) {
    const hideGoogleMapsButton = appMode === "training";
    openGoogleMapsButton.hidden = hideGoogleMapsButton;
    openGoogleMapsButton
      .closest(".button-row")
      ?.classList.toggle("single-action", hideGoogleMapsButton);
  }
  updateGpsTrainingUI();
  updateModeGuidance();
  if (appMode !== "report") {
    clearReportDraft();
    const dialog = document.getElementById("report-dialog");
    if (dialog && dialog.open) dialog.close();
  }
















  const evacuationButton =
    document.getElementById("evacuation-mode-button");
















  const reportButton =
    document.getElementById("report-mode-button");
















  const tourismButton =
    document.getElementById("tourism-mode-button");
















  if (!evacuationButton || !reportButton || !tourismButton) return;
















  const isEvacuationMode = appMode === "evacuation";
  const isReportMode = appMode === "report";
  const isTourismMode = appMode === "tourism";
















  evacuationButton.classList.toggle(
    "active",
    isEvacuationMode
  );
















  reportButton.classList.toggle(
    "active",
    isReportMode
  );
















  tourismButton.classList.toggle(
    "active",
    isTourismMode
  );
















  evacuationButton.setAttribute(
    "aria-pressed",
    String(isEvacuationMode)
  );
















  reportButton.setAttribute(
    "aria-pressed",
    String(isReportMode)
  );
















  tourismButton.setAttribute(
    "aria-pressed",
    String(isTourismMode)
  );
}
































function setupModeSwitch() {
  const evacuationButton =
    document.getElementById("evacuation-mode-button");
















  const reportButton =
    document.getElementById("report-mode-button");
















  const tourismButton =
    document.getElementById("tourism-mode-button");
















  if (!evacuationButton || !reportButton || !tourismButton) {
    console.warn("モード切替ボタンが見つかりません。");
    return;
  }
















  evacuationButton.addEventListener("click", () => {
    setAppMode("evacuation");
  });
















  reportButton.addEventListener("click", () => {
    setAppMode("report");
  });
















  tourismButton.addEventListener("click", () => {
    setAppMode("tourism");
  });
















  // 起動時は避難モード
  setAppMode("evacuation");
}
















/* ========== 避難ビル追加機能 ========== */
// 公式データ、Supabaseの共有投稿、ブラウザ保存データをまとめて読み込む。
// 既存の loadDestinations() / loadEvacPoints() は残しているが、initMap() からはこの関数を使う。
async function loadAllDestinations() {
  try {
    const sharedBuildingsPromise = typeof loadCommunityBuildings === "function"
      ? loadCommunityBuildings().catch((error) => {
          console.warn("共有避難ビルを読み込めませんでした。", error?.message || "unknown_error");
          return [];
        })
      : Promise.resolve([]);
    const currentUserPromise = typeof getCommunityUserId === "function"
      ? getCommunityUserId().catch(() => null)
      : Promise.resolve(null);
    const [buildingResponse, pointResponse, communityBuildingData, currentUserId] = await Promise.all([
      fetch("./destinations.json?v=20260911-2"),
      fetch("./evac_points.json"),
      sharedBuildingsPromise,
      currentUserPromise,
    ]);
    if (currentUserId) communityCurrentUserId = currentUserId;
















    if (!buildingResponse.ok) {
      throw new Error(`destinations.json: HTTP ${buildingResponse.status}`);
    }
    if (!pointResponse.ok) {
      throw new Error(`evac_points.json: HTTP ${pointResponse.status}`);
    }
















    const buildingData = await buildingResponse.json();
    const pointData = await pointResponse.json();
















    const officialBuildings = buildingData.map((dest) => ({
      ...dest,
      name_en: dest.name_en ?? dest.name,
      source: "official",
      markerType: "building",
    }));
















    const evacuationPoints = pointData.map((point) => ({
      name: point.name,
      name_en: point.name_en ?? point.name,
      location: {
        lat: point.location?.lat ?? point.lat,
        lng: point.location?.lng ?? point.lng,
      },
      source: "official",
      markerType: "point",
    }));
















    const userBuildings = loadUserBuildings().map((dest) => ({
      ...dest,
      markerType: "building",
    }));
















    const communityBuildings = communityBuildingData.map((building) => ({
      id: building.id,
      name: building.name,
      name_en: building.name,
      location: { lat: building.latitude, lng: building.longitude },
      source: "community",
      contributor_user_id: building.contributor_user_id,
      markerType: "building",
    }));
















    destinations = [
      ...officialBuildings,
      ...evacuationPoints,
      ...communityBuildings,
      ...userBuildings,
    ];
















    destinations.forEach((dest) => {
      dest.marker = addCustomMarker(
        dest.location,
        getDisplayNameFor(dest),
        dest.markerType || "building",
        dest.source || "official",
        dest
      );
    });
    renderBuildingList();
    destinationsReady = true;
    const pendingStart = pendingEvacuationStart;
    pendingEvacuationStart = null;
    if (pendingStart &&
        pendingStart.requestId === evacuationSearchRequestId &&
        isEvacuationRouteMode()) {
      findClosestPoint(pendingStart.location, pendingStart.requestId);
    }
  } catch (error) {
    destinationsReady = false;
    pendingEvacuationStart = null;
    console.error(error);
    displayMessage("避難先データの読み込みエラー: " + error.message);
  }
}
















async function refreshCommunityBuildings() {
  const button = document.getElementById("refresh-community-buildings");
  const status = document.getElementById("building-refresh-status");
  if (button?.disabled) return;
  if (button) {
    button.disabled = true;
    button.textContent = t("building_refreshing");
  }
  if (status) status.textContent = "";
















  try {
    const rows = await loadCommunityBuildings();
    const previous = destinations.filter((dest) => dest.source === "community");
    previous.forEach((building) => building.marker?.setMap(null));
    destinations = destinations.filter((dest) => dest.source !== "community");
















    if (latestDestination?.source === "community") {
      latestDestination = null;
      lastDistanceMeters = null;
      lastDurationText = null;
      infoWindow?.close();
      directionsRenderer?.setDirections({ routes: [] });
      displayMessage(t("info_hint"));
    }
















    const refreshed = rows.map((building) => ({
      id: building.id,
      name: building.name,
      name_en: building.name,
      location: { lat: building.latitude, lng: building.longitude },
      source: "community",
      contributor_user_id: building.contributor_user_id,
      markerType: "building",
    }));
    refreshed.forEach((building) => {
      building.marker = addCustomMarker(building.location, getDisplayNameFor(building), "building", "community");
    });
    destinations.push(...refreshed);
    renderBuildingList();
    if (status) status.textContent = t("building_refresh_done", { count: fmtNum(refreshed.length) });
  } catch (_) {
    if (status) status.textContent = t("building_refresh_failed");
  } finally {
    if (button) {
      button.disabled = false;
      button.textContent = t("building_refresh");
    }
  }
}
















// 水平避難ポイントを除き、避難ビルだけを一覧へ表示する。
function renderBuildingList() {
  const listElement = document.getElementById("building-list");
  const countElement = document.getElementById("building-list-count");
  if (!listElement || !countElement) return;
















  const allBuildings = destinations
    .filter((dest) => dest.markerType === "building")
    .slice()
    .sort((a, b) => getDisplayNameFor(a).localeCompare(getDisplayNameFor(b), LANG));
  const filterValue = document.getElementById("destination-type-filter")?.value || "all";
  const buildings = allBuildings.filter((building) => {
    if (filterValue === "tsunami_building") return building.source === "official" && building.evacuation_category === "tsunami_evacuation_building";
    if (filterValue === "emergency_place") return building.source === "official" && building.evacuation_category === "designated_emergency_place_tsunami";
    if (filterValue === "shelter") return building.source === "official" && building.is_designated_shelter === true;
    if (filterValue === "review") return building.source === "official" && building.classification_status === "review_needed";
    if (filterValue === "user_added") return building.source === "community" || building.source === "user";
    return true;
  });
















  countElement.textContent = filterValue === "all"
    ? t("building_list_count", { count: fmtNum(buildings.length) })
    : t("building_list_filtered_count", { visible: fmtNum(buildings.length), total: fmtNum(allBuildings.length) });
  listElement.replaceChildren();
















  if (buildings.length === 0) {
    const empty = document.createElement("p");
    empty.className = "building-list-empty";
    empty.textContent = t("building_list_empty");
    listElement.appendChild(empty);
    return;
  }
















  buildings.forEach((building) => {
    const item = document.createElement("article");
    item.className = "building-list-item";
















    const name = document.createElement("p");
    name.className = "building-list-name";
    name.textContent = getDisplayNameFor(building);
















    const source = document.createElement("span");
    source.className = "building-list-source";
    const sourceKey = building.source === "user"
      ? "building_list_local"
      : building.source === "community" ? "building_list_shared" : "building_list_official";
    source.textContent = t(sourceKey);
















    const typeBadges = document.createElement("div");
    typeBadges.className = "building-list-tags";
    if (building.source === "official") {
      const categoryKey = building.evacuation_category === "tsunami_evacuation_building"
        ? "building_type_tsunami_building"
        : building.evacuation_category === "designated_emergency_place_tsunami"
          ? "building_type_emergency_place"
          : null;
      if (categoryKey) {
        const categoryBadge = document.createElement("span");
        categoryBadge.className = "building-list-type";
        categoryBadge.textContent = t(categoryKey);
        typeBadges.appendChild(categoryBadge);
      }
      if (building.is_designated_shelter === true) {
        const shelterBadge = document.createElement("span");
        shelterBadge.className = "building-list-type shelter";
        shelterBadge.textContent = t("building_type_also_shelter");
        typeBadges.appendChild(shelterBadge);
      }
      if (building.classification_status === "review_needed") {
        const reviewBadge = document.createElement("span");
        reviewBadge.className = "building-list-type review";
        reviewBadge.textContent = t("building_type_review_needed");
        typeBadges.appendChild(reviewBadge);
      }
    }
















    const showButton = document.createElement("button");
    showButton.type = "button";
    showButton.className = "building-list-map-button";
    showButton.textContent = t("building_list_show_map");
    showButton.addEventListener("click", () => {
      if (!map || !building.location) return;
      map.panTo(building.location);
      map.setZoom(Math.max(map.getZoom() || 15, 17));
      document.getElementById("building-list-panel")?.removeAttribute("open");
    });
















    item.append(name, source);
    if (typeBadges.childElementCount > 0) item.appendChild(typeBadges);
    if (canManageBuilding(building)) {
      const actions = document.createElement("div");
      actions.className = "building-list-actions";
      const editButton = document.createElement("button");
      editButton.type = "button";
      editButton.className = "building-list-edit-button";
      editButton.textContent = t("building_list_edit");
      editButton.addEventListener("click", () => showBuildingNameEditor(building, item));
      const deleteButton = document.createElement("button");
      deleteButton.type = "button";
      deleteButton.className = "building-list-delete-button";
      deleteButton.textContent = t("building_list_delete");
      deleteButton.addEventListener("click", () => deleteUserBuilding(building));
      actions.append(showButton, editButton, deleteButton);
      item.appendChild(actions);
    } else {
      item.appendChild(showButton);
    }
    listElement.appendChild(item);
  });
}
















function canManageBuilding(building) {
  if (!IS_BUILDING_ADMIN_VIEW) return false;
  return building?.source === "user" ||
    (building?.source === "community" && communityCurrentUserId &&
      building.contributor_user_id === communityCurrentUserId);
}
















// 自分で追加した避難ビルの施設名だけを、一覧内で編集する。
function showBuildingNameEditor(building, item) {
  if (!canManageBuilding(building)) return;
  item.replaceChildren();
















  const label = document.createElement("label");
  label.className = "building-list-edit-label";
  label.textContent = t("building_list_edit_name");
  const input = document.createElement("input");
  input.className = "building-list-edit-input";
  input.type = "text";
  input.value = building.name;
  input.maxLength = 100;
  label.appendChild(input);
















  const status = document.createElement("p");
  status.className = "building-list-edit-status";
  status.setAttribute("role", "status");
















  const actions = document.createElement("div");
  actions.className = "building-list-actions";
  const saveButton = document.createElement("button");
  saveButton.type = "button";
  saveButton.className = "building-list-save-button";
  saveButton.textContent = t("building_list_save");
  const cancelButton = document.createElement("button");
  cancelButton.type = "button";
  cancelButton.className = "building-list-cancel-button";
  cancelButton.textContent = t("building_list_edit_cancel");
















  saveButton.addEventListener("click", async () => {
    const newName = input.value.trim();
    if (!newName) {
      status.textContent = t("building_list_name_required");
      input.focus();
      return;
    }
    const duplicate = destinations.some((dest) =>
      dest !== building && String(dest.name || "").trim() === newName
    );
    if (duplicate) {
      status.textContent = t("building_list_name_duplicate");
      input.focus();
      return;
    }
















    if (building.source === "community") {
      saveButton.disabled = true;
      cancelButton.disabled = true;
      try {
        await updateCommunityBuilding(building.id, newName);
      } catch (_) {
        status.textContent = t("building_list_save_failed");
        saveButton.disabled = false;
        cancelButton.disabled = false;
        return;
      }
    }
















    const previousName = building.name;
    const previousNameEn = building.name_en;
    building.name = newName;
    building.name_en = newName;
    if (building.source === "user") {
      try {
        saveUserBuildings();
      } catch (_) {
        building.name = previousName;
        building.name_en = previousNameEn;
        status.textContent = t("building_list_save_failed");
        return;
      }
    }
    if (building.marker?.setTitle) building.marker.setTitle(newName);
    renderBuildingList();
  });
  cancelButton.addEventListener("click", renderBuildingList);
















  actions.append(saveButton, cancelButton);
  item.append(label, actions, status);
  input.focus();
  input.select();
}
















// 自分で追加した避難ビルを、確認後に一覧・地図・保存データから削除する。
async function deleteUserBuilding(building) {
  if (!canManageBuilding(building)) return;
  if (!window.confirm(t("building_list_delete_confirm", { name: getDisplayNameFor(building) }))) return;
















  if (building.source === "community") {
    try {
      await deleteCommunityBuilding(building.id);
    } catch (_) {
      window.alert(t("building_list_delete_failed"));
      return;
    }
  }
















  const index = destinations.indexOf(building);
  if (index < 0) return;
  const wasLatestDestination = latestDestination === building;
  destinations.splice(index, 1);
  if (building.source === "user") {
    try {
      saveUserBuildings();
    } catch (_) {
      destinations.splice(index, 0, building);
      window.alert(t("building_list_delete_failed"));
      return;
    }
  }
















  if (building.marker?.setMap) building.marker.setMap(null);
  if (wasLatestDestination) {
    latestDestination = null;
    lastDistanceMeters = null;
    lastDurationText = null;
    infoWindow?.close();
    directionsRenderer?.setDirections({ routes: [] });
    displayMessage(t("info_hint"));
  }
  renderBuildingList();
}
















// ブラウザに保存されている追加ビルを配列として返す。
function loadUserBuildings() {
  try {
    const saved = localStorage.getItem(USER_BUILDINGS_KEY);
    if (!saved) return [];
















    const parsed = JSON.parse(saved);
    if (!Array.isArray(parsed)) return [];
















    return parsed
      .map((building) => ({
        id: building.id || `user-${Date.now()}`,
        name: String(building.name || "").trim(),
        name_en: String(building.name_en || building.name || "").trim(),
        location: {
          lat: Number(building.location?.lat),
          lng: Number(building.location?.lng),
        },
        source: "user",
      }))
      .filter((building) =>
        building.name &&
        Number.isFinite(building.location.lat) &&
        Number.isFinite(building.location.lng)
      );
  } catch (error) {
    console.error("追加避難ビルの読み込みエラー:", error);
    return [];
  }
}
















// destinations 配列のうち、画面から追加したビルだけを保存する。
function saveUserBuildings() {
  const userBuildings = destinations
    .filter((dest) => dest.source === "user")
    .map((dest) => ({
      id: dest.id,
      name: dest.name,
      name_en: dest.name_en || dest.name,
      location: {
        lat: dest.location.lat,
        lng: dest.location.lng,
      },
      source: "user",
    }));
















  localStorage.setItem(USER_BUILDINGS_KEY, JSON.stringify(userBuildings));
}
















// 地図で避難ビルの位置を選ぶ。確定前の位置は保存しない。
function updateBuildingLocationUI() {
  const pick = document.getElementById("pick-building-location");
  const cancel = document.getElementById("cancel-building-location");
  const add = document.getElementById("add-building-button");
  const status = document.getElementById("building-location-status");
  const formSummary = document.querySelector("#building-form > summary");
  document.body.classList.toggle("building-location-selecting", isSelectingBuildingLocation);
  if (formSummary) {
    formSummary.textContent = isSelectingBuildingLocation
      ? t("building_form_tap_map_title")
      : t("building_form_title");
  }
  if (pick) {
    pick.setAttribute("aria-pressed", String(isSelectingBuildingLocation));
    pick.textContent = buildingLocation
      ? t("building_form_repick_location")
      : t("building_form_pick_location");
  }
  if (cancel) cancel.hidden = !isSelectingBuildingLocation && !buildingLocation;
  if (add) add.disabled = !buildingLocation || isSelectingBuildingLocation;
  if (status) status.textContent = isSelectingBuildingLocation
    ? t("building_form_location_selecting")
    : buildingLocation
      ? t("building_form_location_selected")
      : t("building_form_location_unselected");
}
















function clearBuildingLocation() {
  isSelectingBuildingLocation = false;
  buildingLocation = null;
  if (buildingLocationMarker) buildingLocationMarker.setMap(null);
  buildingLocationMarker = null;
  updateBuildingLocationUI();
}
















function selectBuildingLocation(location) {
  if (!IS_BUILDING_ADMIN_VIEW ||
      !isSelectingBuildingLocation || appMode !== "evacuation" || !location) return;
  const lat = location.lat();
  const lng = location.lng();
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
  buildingLocation = { lat, lng };
  if (buildingLocationMarker) buildingLocationMarker.setMap(null);
  buildingLocationMarker = new google.maps.Marker({
    position: buildingLocation, map, label: "+", title: t("building_form_marker_title"), clickable: false,
  });
  isSelectingBuildingLocation = false;
  updateBuildingLocationUI();
  if (window.matchMedia("(max-width: 768px)").matches) {
    document.getElementById("building-form").open = true;
  }
}
















// 施設名と地図で選んだ位置から、共有避難ビルを追加する。
async function addEvacuationBuilding() {
  if (!IS_BUILDING_ADMIN_VIEW) return;
  const nameElement = document.getElementById("building-name");
  const statusElement = document.getElementById("building-status");
















  if (!nameElement) {
    console.error("避難ビル追加フォームが index.html にありません。");
    return;
  }
















  const name = nameElement.value.trim();
  if (appMode !== "evacuation" || isSelectingBuildingLocation) return;
  const lat = buildingLocation?.lat;
  const lng = buildingLocation?.lng;
















  const setStatus = (message) => {
    if (statusElement) statusElement.textContent = message;
  };
















  if (!name) {
    setStatus(t("building_form_name_required"));
    return;
  }
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    setStatus(t("building_form_location_required"));
    return;
  }
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    setStatus(t("building_form_location_invalid"));
    return;
  }
















  const location = { lat, lng };
  const duplicate = destinations.some((dest) => {
    if (!dest.location) return false;
    const sameName = String(dest.name || "").trim() === name;
    const nearSamePosition = getDistanceInMeters(dest.location, location) <= 3;
    return sameName || nearSamePosition;
  });
  if (duplicate) {
    setStatus(t("building_form_duplicate"));
    return;
  }
















  const newBuilding = {
    id: (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function")
      ? crypto.randomUUID()
      : "user-" + Date.now(),
    name,
    name_en: name,
    location,
    source: "community",
    markerType: "building",
  };
















  const addButton = document.getElementById("add-building-button");
  if (addButton) addButton.disabled = true;
  setStatus(t("building_form_saving"));
  try {
    const saved = await saveCommunityBuilding({
      id: newBuilding.id,
      name,
      latitude: lat,
      longitude: lng,
    });
    newBuilding.contributor_user_id = saved.contributor_user_id;
    communityCurrentUserId = saved.contributor_user_id;
  } catch (_) {
    setStatus(t("building_form_save_failed"));
    updateBuildingLocationUI();
    return;
  }
















  destinations.push(newBuilding);
  newBuilding.marker = addCustomMarker(
    newBuilding.location,
    getDisplayNameFor(newBuilding),
    "building",
    "community"
  );
  renderBuildingList();
  clearBuildingLocation();
















  map.panTo(newBuilding.location);
  map.setZoom(Math.max(map.getZoom() || 15, 17));
















  setStatus(t("building_form_saved", { name }));
  nameElement.value = "";
}
















// index.html の追加ボタンを JavaScript の処理につなぐ。
function setupBuildingForm() {
  const button = document.getElementById("add-building-button");
  if (!button) {
    console.warn("add-building-button が見つかりません。index.html に追加フォームを貼り付けてください。");
    return;
  }
















  document.getElementById("pick-building-location").addEventListener("click", () => {
    if (!IS_BUILDING_ADMIN_VIEW || appMode !== "evacuation") return;
    isSelectingBuildingLocation = true;
    const status = document.getElementById("building-status");
    if (status) status.textContent = "";
    updateBuildingLocationUI();
    if (window.matchMedia("(max-width: 768px)").matches) {
      document.getElementById("building-form").open = false;
    }
  });
  document.getElementById("cancel-building-location").addEventListener("click", clearBuildingLocation);
  document.getElementById("refresh-community-buildings")?.addEventListener("click", refreshCommunityBuildings);
  document.getElementById("refresh-community-reports")?.addEventListener("click", refreshCommunityReportMarkers);
  updateBuildingLocationUI();
  button.addEventListener("click", addEvacuationBuilding);
}
















/* ========== 公開 ========== */
window.openGpsTrainingMethodDialog = openGpsTrainingMethodDialog;
window.isSelfGuidedGpsTraining = isSelfGuidedGpsTraining;
window.initMap = initMap;
window.useCurrentLocation = useCurrentLocation;
window.launchGoogleMap = launchGoogleMap;