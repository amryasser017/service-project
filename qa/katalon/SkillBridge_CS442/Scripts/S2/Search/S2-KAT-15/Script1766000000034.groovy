import static com.kms.katalon.core.testobject.ObjectRepository.findTestObject
import com.kms.katalon.core.webui.keyword.WebUiBuiltInKeywords as WebUI
import internal.GlobalVariable as GlobalVariable
import qa.SB as SB

// S2-KAT-15 - Category chip filter
// Technique: EP filter | Data: first category chip
// Expected: Chip is pressed; results limited to that category
try {
	SB.open('/skills')
	SB.click('main button[aria-pressed="false"]')
	SB.expectVisible('main button[aria-pressed="true"]')
	SB.expectVisible(SB.SKILL_CARD)
} finally {
	SB.close()
}
