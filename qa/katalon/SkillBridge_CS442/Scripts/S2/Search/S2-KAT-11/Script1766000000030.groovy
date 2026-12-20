import static com.kms.katalon.core.testobject.ObjectRepository.findTestObject
import com.kms.katalon.core.webui.keyword.WebUiBuiltInKeywords as WebUI
import internal.GlobalVariable as GlobalVariable
import qa.SB as SB

// S2-KAT-11 - Search skills for 'lean'
// Technique: EP valid (match) | Data: q=lean
// Expected: At least one card mentioning 'Lean'
try {
	SB.open('/skills')
	SB.type(SB.SEARCH, 'lean')
	SB.expectText(SB.SKILL_CARD, 'Lean')
} finally {
	SB.close()
}
